import { test, expect } from "@playwright/test";
import { ADMIN, importRows, signIn, studentId, uid } from "./helpers.js";

test("a student's page counts courses, not results, and lines its table up", async ({ page, request }) => {
  const name = uid("Display");
  await importRows(request, [
    [name, "Mathematics", "2036-1", 95],
    [name, "Mathematics", "2036-2", 92],
    [name, "Physics", "2036-2", 91],
  ]);
  const id = await studentId(request, name);
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto(`/students/${id}`);

  const stat = page.locator(".card--stat", { hasText: "Courses taken" });
  await expect(stat.locator("p")).toHaveText("2");

  const textLeft = (locator) =>
    locator.evaluate((cell) => cell.getBoundingClientRect().left + parseFloat(getComputedStyle(cell).paddingLeft));
  const table = page.getByRole("table");
  const heading = await textLeft(table.getByRole("columnheader", { name: "Course" }));
  const value = await textLeft(table.getByRole("cell", { name: "Mathematics", exact: true }).first());
  expect(Math.abs(heading - value)).toBeLessThan(1);

  await page.goto(`/students?search=${name}`);
  await expect(page.getByRole("cell", { name: "4.00", exact: true }).first()).toBeVisible();
});
