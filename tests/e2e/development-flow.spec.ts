import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function answerIllustrativeLesson(page: Page) {
  await page.getByRole("button", { name: "Mintalecke indítása" }).click();
  await page.getByLabel("Jó napot").check();
  await page.getByRole("button", { name: "Válasz ellenőrzése" }).click();
  await page.getByRole("button", { name: "Következő feladat" }).click();
  await page.getByRole("textbox").fill("Bună ziua!");
  await page.getByRole("button", { name: "Válasz ellenőrzése" }).click();
}

test("completes, persists and resets the illustrative lesson", async ({ page }) => {
  await page.goto("/hu");
  await expect(page.getByRole("heading", { name: "POD alkalmazásalap" })).toBeVisible();
  await expect(page.getByText(/Szemléltető tartalom/)).toBeVisible();

  await answerIllustrativeLesson(page);
  await page.getByRole("button", { name: "Következő feladat" }).click();
  await expect(page.getByTestId("xp-value")).toHaveText("100");

  await page.reload();
  await expect(page.getByTestId("xp-value")).toHaveText("100");
  await page.getByRole("button", { name: "Fejlesztői profil törlése" }).click();
  await expect(page.getByTestId("xp-value")).toHaveText("0");
});

test("replaying a lesson from another open page preserves one award and the same region count", async ({ page, context }) => {
  const replayPage = await context.newPage();
  await Promise.all([page.goto("/hu"), replayPage.goto("/hu")]);
  await answerIllustrativeLesson(page);
  await answerIllustrativeLesson(replayPage);
  const finish = (target: Page) => target.getByRole("button", { name: "Következő feladat" }).click();
  await Promise.all([finish(page), finish(replayPage)]);
  await Promise.all([page, replayPage].map((target) =>
    expect(target.getByRole("heading", { name: "A mintalecke kész." })).toBeVisible()));
  await page.reload();
  await expect(page.getByTestId("xp-value")).toHaveText("100");
  await expect(page.getByRole("article").filter({ hasText: "Feloldott régiók" }).locator("strong")).toHaveText("2");
});

test("has no automatically detectable serious accessibility violations", async ({ page }) => {
  await page.goto("/ro");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""))).toEqual([]);
});
