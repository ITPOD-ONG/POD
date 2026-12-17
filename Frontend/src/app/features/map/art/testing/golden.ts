/**
 * Golden outputs of the prototype's renderers, captured from a read-only reference copy of the prototype. The
 * renderers number their SVG ids from a module counter, so two runs only differ in those numbers: the ids are
 * renumbered in order of appearance before comparing.
 */
export type GoldenCase<I> = { input: I; out: string };
type GoldenFile = Readonly<Record<string, unknown>>;

const GENERATED_ID = /\b(dg|ab|uid|pg)(\d+)(?!\d)/g;

export function normalizeIds(html: string): string {
  const seen = new Map<string, number>();
  return html.replace(GENERATED_ID, (match: string, prefix: string) => {
    const n = seen.get(match) ?? seen.size + 1;
    seen.set(match, n);
    return `${prefix}#${n}`;
  });
}

/** The cases whose name starts with `prefix`, as [name, case] pairs for it.each. */
export function goldenCases<I>(file: GoldenFile, prefix: string): [string, GoldenCase<I>][] {
  return Object.entries(file)
    .filter(([name]) => name.startsWith(prefix))
    .map(([name, value]) => [name, value as GoldenCase<I>]);
}

/** A single captured output. */
export function goldenOutput(file: GoldenFile, name: string): string {
  const value = file[name];
  if (typeof value !== 'string') throw new Error(`golden: no output ${name}`);
  return value;
}
