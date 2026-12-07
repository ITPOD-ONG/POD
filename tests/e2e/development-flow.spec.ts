import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("completes, persists and resets the illustrative lesson", async ({ page }) => {
  await page.goto("/hu");
  await expect(page.getByRole("heading", { name: "POD alkalmazásalap" })).toBeVisible();
  await expect(page.getByText(/Szemléltető tartalom/)).toBeVisible();

  await page.getByRole("button", { name: "Mintalecke indítása" }).click();
  await page.getByLabel("Jó napot").check();
  await page.getByRole("button", { name: "Válasz ellenőrzése" }).click();
  await page.getByRole("button", { name: "Következő feladat" }).click();
  await page.getByRole("textbox").fill("Bună ziua!");
  await page.getByRole("button", { name: "Válasz ellenőrzése" }).click();
  await page.getByRole("button", { name: "Következő feladat" }).click();
  await expect(page.getByTestId("xp-value")).toHaveText("100");

  await page.reload();
  await expect(page.getByTestId("xp-value")).toHaveText("100");
  await page.getByRole("button", { name: "Fejlesztői profil törlése" }).click();
  await expect(page.getByTestId("xp-value")).toHaveText("0");
});

test("has no automatically detectable serious accessibility violations", async ({ page }) => {
  await page.goto("/ro");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""))).toEqual([]);
});
