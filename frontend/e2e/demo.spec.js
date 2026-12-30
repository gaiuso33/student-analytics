import { test, expect } from "@playwright/test";
import { signOut } from "./helpers.js";

const demoButton = (page) => page.getByRole("button", { name: "Try the demo" });

test.describe("the demo button", () => {
  test("a visitor gets in with one click, read-only, and can leave again", async ({ page }) => {
    await page.goto("/login");
    await demoButton(page).click();
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
    await expect(page.getByText("Viewer", { exact: true })).toBeVisible();

    const nav = page.getByRole("navigation", { name: "Main" });
    for (const hidden of ["Users", "Audit log", "Import data"]) {
      await expect(nav.getByRole("link", { name: hidden })).toHaveCount(0);
    }
    await nav.getByRole("link", { name: "Account" }).click();
    await expect(page.getByText("This is the shared demo account")).toBeVisible();
    await expect(page.getByRole("button", { name: "Change password" })).toHaveCount(0);

    await signOut(page);
    await expect(demoButton(page)).toBeVisible();
  });

  test("it is hidden where the demo is switched off", async ({ page }) => {
    await page.route("**/api/auth/demo", (route) => route.fulfill({ json: { enabled: false } }));
    const answered = page.waitForResponse("**/api/auth/demo");
    await page.goto("/login");
    await answered;
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await expect(demoButton(page)).toHaveCount(0);
  });

  test("it appears once a sleeping server wakes up", async ({ page }) => {
    let calls = 0;
    await page.route("**/api/auth/demo", (route) => {
      calls += 1;
      return calls === 1 ? route.abort() : route.continue();
    });
    await page.goto("/login");
    await expect(page.getByText("Connecting to the server.")).toBeVisible();
    await expect(demoButton(page)).toBeVisible();
    await expect(page.getByText("Connecting to the server.")).toHaveCount(0);
  });
});
