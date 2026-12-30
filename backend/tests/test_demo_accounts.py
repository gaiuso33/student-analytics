import os
import sqlite3
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from base import ApiTestCase  # noqa: E402
from app import create_app  # noqa: E402


class DemoViewerTests(ApiTestCase):
    config = {"DEMO_VIEWER_USERNAME": "demo-viewer", "DEMO_VIEWER_PASSWORD": "demo-viewer-pw-1"}

    def test_demo_viewer_exists_and_is_read_only(self):
        token = self.login("demo-viewer", "demo-viewer-pw-1")
        me = self.client.get("/api/auth/me", headers=self.auth(token)).get_json()["user"]
        self.assertEqual(me["role"], "viewer")
        self.assertTrue(self.get("/api/students", token))
        res = self.request("POST", "/api/students", token, json={"name": "Nope"})
        self.assertEqual(res.status_code, 403)


class DemoViewerSkippedTests(unittest.TestCase):
    def make(self, **config):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        app = create_app({
            "DATABASE": os.path.join(tmp.name, "t.db"), "SECRET_KEY": "k", "SEED_IF_EMPTY": False,
            "ADMIN_USERNAME": "boss", "ADMIN_PASSWORD": "a-long-admin-pw-1", **config,
        })
        return app.test_client()

    def can_login(self, client, user, pw):
        return client.post("/api/auth/login", json={"username": user, "password": pw}).status_code == 200

    def test_weak_demo_password_is_ignored_but_app_starts(self):
        client = self.make(DEMO_VIEWER_USERNAME="viewer", DEMO_VIEWER_PASSWORD="short")
        self.assertFalse(self.can_login(client, "viewer", "short"))
        self.assertTrue(self.can_login(client, "boss", "a-long-admin-pw-1"))

    def test_demo_username_cannot_clash_with_admin(self):
        client = self.make(DEMO_VIEWER_USERNAME="BOSS", DEMO_VIEWER_PASSWORD="demo-viewer-pw-1")
        self.assertFalse(self.can_login(client, "boss", "demo-viewer-pw-1"))
        self.assertTrue(self.can_login(client, "boss", "a-long-admin-pw-1"))

    def test_no_demo_viewer_unless_both_settings_present(self):
        client = self.make(DEMO_VIEWER_USERNAME="viewer")
        self.assertFalse(self.can_login(client, "viewer", ""))


class DemoLoginTests(ApiTestCase):
    config = {"DEMO_LOGIN": True, "DEMO_VIEWER_USERNAME": "demo-viewer", "DEMO_VIEWER_PASSWORD": "demo-viewer-pw-1"}

    def demo_token(self):
        res = self.client.post("/api/auth/demo")
        self.assertEqual(res.status_code, 200, res.get_data(as_text=True))
        return res.get_json()["token"]

    def test_signs_in_without_a_password_as_a_read_only_viewer(self):
        self.assertEqual(self.client.get("/api/auth/demo").get_json(), {"enabled": True})
        token = self.demo_token()
        me = self.get("/api/auth/me", token)["user"]
        self.assertEqual((me["username"], me["role"], me["demo"]), ("demo-viewer", "viewer", True))
        self.assertTrue(self.get("/api/students", token))
        self.assertEqual(self.request("POST", "/api/students", token, json={"name": "Nope"}).status_code, 403)
        self.assertEqual(self.request("GET", "/api/users", token).status_code, 403)

    def test_the_shared_account_cannot_be_changed(self):
        token = self.demo_token()
        res = self.request("PATCH", "/api/auth/me", token, json={"email": "visitor@example.com"})
        self.assertEqual(res.status_code, 403)
        res = self.request("POST", "/api/auth/change-password", token,
                           json={"current_password": "demo-viewer-pw-1", "new_password": "a-different-pw-1"})
        self.assertEqual(res.status_code, 403)
        self.login("demo-viewer", "demo-viewer-pw-1")  # still works

    def test_other_accounts_are_not_treated_as_the_demo(self):
        self.assertFalse(self.get("/api/auth/me", self.viewer_token)["user"]["demo"])
        res = self.request("PATCH", "/api/auth/me", self.viewer_token, json={"email": "viewer@example.com"})
        self.assertEqual(res.status_code, 200)


class DemoLoginUnavailableTests(unittest.TestCase):
    def make(self, **config):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = os.path.join(tmp.name, "t.db")
        return create_app({
            "DATABASE": self.path, "SECRET_KEY": "k", "SEED_IF_EMPTY": False,
            "ADMIN_USERNAME": "boss", "ADMIN_PASSWORD": "a-long-admin-pw-1", **config,
        }).test_client()

    def assert_enabled(self, client, enabled):
        self.assertEqual(client.get("/api/auth/demo").get_json(), {"enabled": enabled})
        self.assertEqual(client.post("/api/auth/demo").status_code, 200 if enabled else 404)

    def test_off_unless_switched_on(self):
        self.assert_enabled(self.make(DEMO_VIEWER_USERNAME="viewer", DEMO_VIEWER_PASSWORD="demo-viewer-pw-1"), False)

    def test_needs_a_demo_username(self):
        self.assert_enabled(self.make(DEMO_LOGIN=True, DEMO_VIEWER_USERNAME=None), False)

    def test_works_without_choosing_a_password(self):
        self.assert_enabled(self.make(DEMO_LOGIN=True, DEMO_VIEWER_USERNAME="viewer", DEMO_VIEWER_PASSWORD=None), True)

    def test_never_signs_in_as_the_administrator(self):
        self.assert_enabled(self.make(DEMO_LOGIN=True, DEMO_VIEWER_USERNAME="BOSS",
                                      DEMO_VIEWER_PASSWORD="demo-viewer-pw-1"), False)

    def test_refused_once_the_account_is_promoted_or_deactivated(self):
        client = self.make(DEMO_LOGIN=True, DEMO_VIEWER_USERNAME="viewer")
        self.assert_enabled(client, True)
        for change in ("role = 'staff'", "role = 'viewer', active = 0"):
            with self.subTest(change):
                conn = sqlite3.connect(self.path)
                conn.execute(f"UPDATE users SET {change} WHERE username = 'viewer'")
                conn.commit()
                conn.close()
                self.assert_enabled(client, False)


class AdminPasswordPolicyTests(unittest.TestCase):
    def test_short_admin_password_stops_startup(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(SystemExit) as ctx:
                create_app({
                    "DATABASE": os.path.join(tmp, "t.db"), "SECRET_KEY": "k", "SEED_IF_EMPTY": False,
                    "ADMIN_USERNAME": "boss", "ADMIN_PASSWORD": "short",
                })
            self.assertIn("at least", str(ctx.exception))

    def test_generated_password_is_fine(self):
        with tempfile.TemporaryDirectory() as tmp:
            create_app({"DATABASE": os.path.join(tmp, "t.db"), "SECRET_KEY": "k",
                        "SEED_IF_EMPTY": False, "ADMIN_PASSWORD": None})


if __name__ == "__main__":
    unittest.main()
