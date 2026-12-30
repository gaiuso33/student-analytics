import os
import re
import sqlite3
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from base import ApiTestCase  # noqa: E402
from app import create_app  # noqa: E402
from config import Config  # noqa: E402
from grading import GRADE_BANDS  # noqa: E402

GRADES_JS = os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "src", "utils", "grades.js")


class NigerianScaleTests(ApiTestCase):
    config = {"SEED_IF_EMPTY": False}

    def test_points_at_every_boundary(self):
        cases = {100: 5, 70: 5, 69: 4, 60: 4, 59: 3, 50: 3, 49: 2, 45: 2, 44: 1, 40: 1, 39: 0, 0: 0}
        for score, points in cases.items():
            with self.subTest(score=score):
                sid = self.request("POST", "/api/students", json={"name": f"Score {score}"}).get_json()["id"]
                self.request("POST", f"/api/students/{sid}/records",
                             json={"course": "Math", "semester": "2025-1", "score": score})
                self.assertEqual(self.get(f"/api/students/{sid}")["gpa"], points)

    def test_an_e_is_a_pass(self):
        sid = self.request("POST", "/api/students", json={"name": "Just Passed"}).get_json()["id"]
        for course, score in (("Law", 40), ("Art", 39)):
            self.request("POST", f"/api/students/{sid}/records",
                         json={"course": course, "semester": "2025-1", "score": score})
        self.assertEqual(self.get(f"/api/students/{sid}")["failing_courses"], 1)


class ScaleConsistencyTests(unittest.TestCase):
    def test_website_uses_the_same_scale(self):
        with open(GRADES_JS, encoding="utf-8") as f:
            source = f.read()
        bands = re.findall(r'grade: "(\w)", lowest: (\d+), points: (\d+)', source)
        self.assertEqual([(g, int(low), int(p)) for g, low, p in bands], GRADE_BANDS)
        self.assertEqual(float(re.search(r"PASS_MARK = (\d+)", source).group(1)), Config.PASS_MARK)

    def test_databases_from_older_versions_get_the_new_scale(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "t.db")
            settings = {"DATABASE": path, "SECRET_KEY": "k", "SEED_IF_EMPTY": False,
                        "ADMIN_PASSWORD": "a-long-admin-pw-1"}
            create_app(settings)
            conn = sqlite3.connect(path)
            conn.executescript("""
                INSERT INTO students (name) VALUES ('Old Data');
                INSERT INTO records (student_id, course, semester, score) VALUES (1, 'Math', '2025-1', 72);
                DROP VIEW record_points;
                CREATE VIEW record_points AS SELECT r.id, r.student_id, r.course, r.semester, r.score,
                    CASE WHEN r.score >= 70 THEN 2.0 ELSE 0.0 END AS points FROM records r;
            """)
            conn.close()
            create_app(settings)
            conn = sqlite3.connect(path)
            self.assertEqual(conn.execute("SELECT points FROM record_points").fetchall(), [(5.0,)])
            conn.close()


if __name__ == "__main__":
    unittest.main()
