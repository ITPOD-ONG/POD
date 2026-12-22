import { DRAFT_LEXICON } from '../../src/app/features/map/practice/content/draft-lexicon';
import { DRAFT_ROUNDS } from '../../src/app/features/map/practice/content/draft-rounds';
import type {
  PracticeGameId,
  PracticeRound,
  ProductId,
} from '../../src/app/core/domain/practice/types';
import { type Page, expect } from '../fixtures';

// How the browser tests play the mini games: as a learner would, from what the page shows. The words come from the
// team's draft word tables (the same the app plays from); a round the team wrote is looked up by the id the page
// shows, a recombined one is worked out from its text.

const L = DRAFT_LEXICON;
const ROUNDS = DRAFT_ROUNDS as readonly PracticeRound[];

export const HUB = '/map?world=ro0&noscroll&calm';
export const card = (page: Page, game: PracticeGameId) =>
  page.locator(`[data-practice-card="${game}"]`);
export const layer = (page: Page) => page.locator('.pg-layer');
export const stage = (page: Page) => page.locator('.pg-stage');
export const next = (page: Page) => page.locator('[data-action="practice-next"]');
export const feedback = (page: Page) => page.locator('.pg-layer .q-feedback');
export const level = (page: Page) => page.locator('[data-practice-level]');

export async function openHub(page: Page, query = ''): Promise<void> {
  await page.goto(`${HUB}${query}`);
  await page.locator('.a-bottom [data-action="tab"][data-v="practice"]').click();
  await expect(page.locator('[data-practice-card]')).toHaveCount(9);
}

export async function openGame(page: Page, game: PracticeGameId, query = ''): Promise<void> {
  await openHub(page, query);
  await card(page, game).click();
  await expect(stage(page)).toBeVisible();
}

/** One thing the learner does, and the page's answer to it. */
export async function act(page: Page, press: () => Promise<void>): Promise<void> {
  const before = (await stage(page).getAttribute('data-practice-moves')) ?? '';
  await press();
  await expect(stage(page)).not.toHaveAttribute('data-practice-moves', before);
}

const click = (page: Page, selector: string) =>
  act(page, () => stage(page).locator(selector).first().click());
const solved = async (page: Page) =>
  (await stage(page).getAttribute('data-practice-phase')) === 'solved';
const prompt = async (page: Page) =>
  (await stage(page).locator('[data-practice-prompt]').innerText()).trim();
const authored = async (page: Page) => {
  const id = await stage(page).getAttribute('data-practice-round');
  return ROUNDS.find((round) => round.id === id || `${round.id}_again` === id) ?? null;
};
const fill = (template: string, ...values: string[]) =>
  template.replace(/\{(\d)\}/gu, (_, i: string) => values[Number(i)] ?? '');

/** The shopping list as products: "Două mere și un morcov." → apple, apple, carrot. */
function shopping(text: string): ProductId[] {
  const items: ProductId[] = [];
  for (const chunk of text.replace(/\.$/u, '').split(/, | și /u)) {
    const [first = '', ...rest] = chunk.trim().split(' ');
    const numeral = first.toLocaleLowerCase('ro');
    const noun = rest.join(' ');
    const entry = Object.entries(L.products).find(([, p]) => p.ro === noun || p.roMany === noun);
    if (!entry) throw new Error(`piata: unknown product in "${chunk}"`);
    const [id, product] = entry;
    const count =
      numeral === product.roOne
        ? 1
        : numeral === product.roTwo
          ? 2
          : L.numerals.ro.indexOf(numeral) + 3;
    if (count < 1 || count > 8) throw new Error(`piata: unknown quantity in "${chunk}"`);
    for (let i = 0; i < count; i++) items.push(id as ProductId);
  }
  return items;
}

/** Plays the round on the page to its end, without a mistake wherever the page gives enough to know the answer. */
export async function solveRound(page: Page, game: PracticeGameId): Promise<void> {
  const box = stage(page);
  await expect(box).toHaveAttribute('data-practice-phase', 'playing');
  switch (game) {
    case 'pisica':
      while (!(await solved(page))) {
        const said = await prompt(page);
        const place = Object.entries(L.places).find(
          ([, name]) => fill(L.catSentence.ro, name.ro) === said,
        )?.[0];
        if (!place) throw new Error(`pisica: no place for "${said}"`);
        await click(page, `[data-practice-value="${place}"]`);
      }
      break;
    case 'fire': {
      const ids = await box
        .locator('[data-practice-side="target"]')
        .evaluateAll((all) => all.map((el) => el.getAttribute('data-practice-value') ?? ''));
      for (const id of ids) {
        await click(page, `[data-practice-side="target"][data-practice-value="${id}"]`);
        await click(page, `[data-practice-side="familiar"][data-practice-value="${id}"]`);
      }
      break;
    }
    case 'traseu':
      while (!(await solved(page))) {
        const step = await box.locator('[aria-current="step"]').getAttribute('data-practice-step');
        await click(page, `.pad [data-practice-value="${step ?? ''}"]`);
      }
      break;
    case 'piata':
      for (const product of shopping(await prompt(page))) {
        await click(page, `.stall [data-practice-value="${product}"]`);
      }
      await click(page, '[data-action="practice-check"]');
      break;
    case 'silabe': {
      const round = await authored(page);
      const word = await prompt(page);
      const syllables =
        round?.game === 'silabe'
          ? round.word.ro.syllables
          : L.syllableWords.find((entry) => entry.hu.join('') === word)?.ro;
      if (!syllables) throw new Error(`silabe: no word for "${word}"`);
      for (const syllable of syllables) {
        await click(page, `[data-practice-text="${syllable}"]:not([aria-disabled="true"])`);
      }
      await click(page, '[data-action="practice-check"]');
      break;
    }
    case 'culori': {
      const said = await prompt(page);
      const goal = (['green', 'orange', 'purple'] as const).find(
        (mix) => L.mixPrompt[mix].ro === said,
      );
      if (!goal) throw new Error(`culori: no colour for "${said}"`);
      for (const paint of L.mixes[goal]) await click(page, `[data-practice-value="${paint}"]`);
      const round = await authored(page);
      if (round?.game === 'culori') {
        await click(page, `.q-opts [data-practice-value="${round.text.ro.answerId}"]`);
        break;
      }
      const sentence = (await box.locator('[data-practice-sentence]').innerText()).trim();
      const thing = L.colourObjects.find((object) => sentence.startsWith(object.ro));
      if (!thing) throw new Error(`culori: no object in "${sentence}"`);
      const form = L.colourForms[goal][thing.feminine ? 'f' : 'm'];
      await act(page, () => box.locator('.q-opts .opt').getByText(form, { exact: true }).click());
      break;
    }
    case 'radio': {
      await click(page, '[data-action="practice-transcript"]');
      const words = await box
        .locator('[data-practice-word]')
        .evaluateAll((all) => all.map((el) => el.getAttribute('data-practice-word') ?? ''));
      for (const word of words) await click(page, `.pg-grid [data-practice-value="${word}"]`);
      break;
    }
    case 'mesaj': {
      const round = await authored(page);
      if (round?.game === 'mesaj') {
        await click(page, `[data-practice-value="${round.text.ro.answerId}"]`);
        break;
      }
      // A recombined round: the choices are tried one after the other (a wrong one cannot be chosen twice).
      while (!(await solved(page))) await click(page, '.opt:not([aria-disabled="true"])');
      break;
    }
    case 'scris': {
      const round = await authored(page);
      const pairs = [
        ...(round?.game === 'scris' ? round.pairs : []),
        ...L.themes.flatMap((theme) => theme.pairs),
      ];
      while (!(await solved(page))) {
        const word = await prompt(page);
        const pair = pairs.find((item) => item.hu === word);
        if (!pair) throw new Error(`scris: no word for "${word}"`);
        await box.locator('[data-practice-input]').fill(pair.ro);
        await act(page, () => page.keyboard.press('Enter'));
      }
      break;
    }
  }
  await expect(box).toHaveAttribute('data-practice-phase', 'solved');
}

/** Solves the round on the page and goes on to the next one (or to the summary after the tenth). */
export async function playRound(page: Page, game: PracticeGameId): Promise<void> {
  await solveRound(page, game);
  await next(page).click();
}
