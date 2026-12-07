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

  await page.getByRole("button", { name: "Mintalecke indítása" }).click();
  await page.getByLabel("Viszontlátásra").check();
  await page.getByRole("button", { name: "Válasz ellenőrzése" }).click();
  await expect(page.getByRole("status")).toHaveText("Próbáld meg még egyszer.");
  await page.getByLabel("Jó napot").check();
  await page.getByRole("button", { name: "Válasz ellenőrzése" }).click();
  await page.getByRole("button", { name: "Következő feladat" }).click();
  await page.getByRole("textbox").fill("Bună ziua!");
  await page.getByRole("button", { name: "Válasz ellenőrzése" }).click();
  await page.getByRole("button", { name: "Következő feladat" }).click();
  await expect(page.getByTestId("xp-value")).toHaveText("100");

  await page.reload();
  await expect(page.getByTestId("xp-value")).toHaveText("100");
  const loadSavedProgress = () => page.evaluate(() => JSON.parse(localStorage.getItem("pod.progress.v1") ?? "null"));
  const saved = await loadSavedProgress();
  expect(saved).toMatchObject({
    schemaVersion: 3,
    companions: { ro_zero: { stage: "cracked_egg", milestones: [{ stage: "cracked_egg", ceremony: "pending" }] } },
    educational: { attempts: [{ score: 0 }, { score: 1 }, { score: 1 }], vocabulary: { example_vocab_buna_ziua_001: { mistakes: 1 } } },
  });
  expect(saved.educational.attempts[2]).not.toHaveProperty("answer");
  await page.getByRole("button", { name: "Fejlesztői profil törlése" }).click();
  await expect(page.getByTestId("xp-value")).toHaveText("0");
  expect((await loadSavedProgress()).educational).toEqual({ attempts: [], vocabulary: {}, completions: [] });
  expect((await loadSavedProgress()).companions.ro_zero).toEqual({ stage: "intact_egg", milestones: [] });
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
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pod.progress.v1") ?? "null")
    ?.companions.ro_zero.milestones)).toEqual([{ stage: "cracked_egg", ceremony: "pending" }]);
});

test("has no automatically detectable serious accessibility violations", async ({ page }) => {
  await page.goto("/ro");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""))).toEqual([]);
});
