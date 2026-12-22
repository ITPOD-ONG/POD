/*
 * Finds interface text that is not in the interface's language (D-047). Run in the page.
 *
 * Every visible text, label, title, placeholder and alternative text is read with the language it is marked as: the
 * nearest `lang` attribute above it, the page's own otherwise. Learning material carries its own `lang` (a Romanian
 * sentence inside an English page is `lang="ro"`), so what is left under the page's language must be written in it.
 * A text is reported when it has a letter that language does not use, or a common word of another of the app's
 * languages. This cannot prove a text is good English; it does catch a Hungarian or Romanian text left in an English
 * page, which is the defect it exists for.
 */

export type ForeignText = Readonly<{ text: string; why: string; where: string }>;

/** Letters and words that give a language away, per interface language they must not appear in. */
/**
 * `allowed`: names that are the same in every language. `quotes`: a selector for the places where interface text
 * quotes a word of the language being learned ("With accents: roșu"); there the Romanian letters are let through, and
 * a Hungarian text or a Romanian sentence is still reported.
 */
export function findForeignText(
  options: Readonly<{ allowed: readonly string[]; quotes?: string; material?: string }>,
): ForeignText[] {
  const { allowed, quotes, material } = options;
  const page = document.documentElement.lang;
  const HU_LETTERS = /[áéíóöőúüűÁÉÍÓÖŐÚÜŰ]/u;
  const RO_LETTERS = /[ăâîșțĂÂÎȘȚ]/u;
  const word = (list: string) =>
    new RegExp(`(?<![\\p{L}\\p{N}])(?:${list})(?![\\p{L}\\p{N}])`, 'iu');
  const HU_WORDS = word(
    'és|az|egy|van|nem|hogy|vagy|még|már|csak|itt|kell|lecke|leckék|szint|mai|cél|szó|szavak|kincs|fejezet|tovább|vissza|kezdés|folytatás|köszönések|számok|család|színek',
  );
  // "mai" is Hungarian for today and Romanian for more: on a Romanian page it is Romanian.
  const HU_WORDS_NOT_RO = word(
    'és|az|egy|van|nem|hogy|vagy|még|már|csak|itt|kell|lecke|leckék|szint|cél|szó|szavak|kincs|fejezet|tovább|vissza|kezdés|folytatás|köszönések|számok|család|színek',
  );
  const RO_WORDS = word(
    'și|este|sunt|nu|pentru|sau|lecție|lecția|lecții|azi|cuvinte|capitol|înapoi|continuă|începe|comoară|saluturile|numerele|familia|culorile',
  );
  const EN_WORDS = word(
    'the|and|your|you|lesson|lessons|chapter|continue|back|start|today|words|treasure|greetings|numbers|family|colors',
  );
  const rules: Readonly<Record<string, readonly (readonly [RegExp, string])[]>> = {
    en: [
      [HU_LETTERS, 'a Hungarian letter'],
      [RO_LETTERS, 'a Romanian letter'],
      [HU_WORDS, 'a Hungarian word'],
      [RO_WORDS, 'a Romanian word'],
    ],
    hu: [
      [RO_LETTERS, 'a Romanian letter'],
      [RO_WORDS, 'a Romanian word'],
      [EN_WORDS, 'an English word'],
    ],
    ro: [
      [/[áéóöőúüűÁÉÓÖŐÚÜŰ]/u, 'a Hungarian letter'],
      [HU_WORDS_NOT_RO, 'a Hungarian word'],
      [EN_WORDS, 'an English word'],
    ],
  };
  const mine = rules[page];
  if (!mine) return [{ text: page, why: 'an unknown page language', where: 'html' }];

  const found = new Map<string, ForeignText>();
  const langOf = (element: Element): string =>
    element.closest('[lang]')?.getAttribute('lang') ?? page;
  const seen = (element: Element): boolean => {
    if (element.closest('script, style, template, [hidden], [inert]')) return false;
    const check = (element as Element & { checkVisibility?: (o?: object) => boolean })
      .checkVisibility;
    return check ? check.call(element, { visibilityProperty: true }) : true;
  };
  const where = (element: Element): string => {
    const parts: string[] = [];
    for (let at: Element | null = element; at && parts.length < 3; at = at.parentElement) {
      const cls =
        typeof at.className === 'string' && at.className
          ? `.${at.className.trim().split(/\s+/)[0]}`
          : '';
      parts.unshift(`${at.tagName.toLowerCase()}${at.id ? `#${at.id}` : cls}`);
    }
    return parts.join(' > ');
  };
  const judge = (text: string, element: Element, kind: string): void => {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean || langOf(element) !== page || !seen(element)) return;
    if (material && element.closest(material)) return;
    if (
      allowed.some(
        (name) =>
          clean.includes(name) && !mine.some(([rule]) => rule.test(clean.split(name).join(''))),
      )
    )
      return;
    const quoting = !!quotes && page !== 'ro' && !!element.closest(quotes);
    for (const [rule, why] of mine) {
      if (quoting && rule === RO_LETTERS) continue;
      if (rule.test(clean)) {
        found.set(`${kind}|${clean}`, { text: clean, why, where: `${where(element)}${kind}` });
        return;
      }
    }
  };

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const parent = walker.currentNode.parentElement;
    if (parent) judge(walker.currentNode.textContent ?? '', parent, '');
  }
  for (const attribute of ['aria-label', 'title', 'placeholder', 'alt', 'aria-description']) {
    for (const element of document.querySelectorAll(`[${attribute}]`))
      judge(element.getAttribute(attribute) ?? '', element, ` [${attribute}]`);
  }
  // An SVG's own <title> and <desc> are read out as its name.
  for (const element of document.querySelectorAll('svg title, svg desc'))
    judge(element.textContent ?? '', element, ' (svg name)');
  return [...found.values()];
}
