// The learning map's markup, normalized for comparison with its reference snapshots (map-snapshots.spec.ts).
// Runs in the page. Angular's traces are removed: the <pod-*> elements, which add no box (display: contents), and
// their attributes. Classes, attributes and inline style declarations are sorted (a class written twice counts once:
// the Phase 8 prototype wrote cp-tight once for each end of a chapter's stones), generated SVG ids (dg…, ab…) are
// renumbered in order of appearance, whitespace-only text is dropped, and each SVG's markup is kept as a fingerprint
// (FNV-1a of its normalized markup, and its length). Document state is listed first. A region written "@selector" lists
// only its elements' own tags, without their content. The map's is-idle / is-offscreen classes are left out: they say
// which parts of the map are scrolled into view at the moment, not what the page drew.
export function mapSnapshot(regions: readonly string[]): string {
  const lines: string[] = [];
  const fnv = (s: string) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return h.toString(16).padStart(8, '0');
  };
  const ids = (s: string, seen: Record<string, Map<string, number>>) =>
    s.replace(/\b(dg|ab|uid|pg)(\d+)(?!\d)/g, (_m, p: string, n: string) => {
      const map = (seen[p] ??= new Map<string, number>());
      if (!map.has(n)) map.set(n, map.size + 1);
      return `${p}#${String(map.get(n))}`;
    });
  const seen: Record<string, Map<string, number>> = {};
  const VIEW_STATE = ['is-idle', 'is-offscreen'];
  const tagLine = (node: Element, pad: string) => {
    const tag = node.tagName.toLowerCase();
    const attrs = [...node.attributes]
      .filter((a) => !/^(_ng|ng-|pod-)/.test(a.name))
      .map((a) => {
        let v = a.value;
        if (a.name === 'class')
          v = v
            .split(/\s+/)
            .filter((c, i, all) => c && !VIEW_STATE.includes(c) && all.indexOf(c) === i)
            .sort()
            .join(' ');
        if (a.name === 'style')
          v = v
            .split(';')
            .map((d) => d.trim())
            .filter(Boolean)
            .map((d) => d.replace(/\s*:\s*/, ':'))
            .sort()
            .join(';');
        if (a.name === 'src' || a.name === 'href') v = v.replace(/^.*?(assets\/)/, '$1');
        return `${a.name}=${JSON.stringify(ids(v, seen))}`;
      })
      .sort();
    lines.push(`${pad}<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>`);
  };
  const ser = (node: Node, depth: number) => {
    const pad = '  '.repeat(depth);
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node as Text).data;
      if (!/^\s*$/.test(text)) lines.push(pad + JSON.stringify(text));
      return;
    }
    if (!(node instanceof Element)) return;
    // The Design Lab's links to the prototype's former art styles were not ported (approved in Phase 0): their row is
    // left out.
    if (node.matches('.w-lab > .w-labrow:has(.w-cmp-txt)')) return;
    const tag = node.tagName.toLowerCase();
    if (tag.startsWith('pod-')) {
      for (const child of node.childNodes) ser(child, depth);
      return;
    }
    tagLine(node, pad);
    if (tag === 'svg') {
      // Without the comments Angular leaves where a template has a condition (the language menu's flags).
      const markup = node.innerHTML.replace(/<!--.*?-->/g, '');
      const inner = ids(markup.replace(/\s+/g, ' ').replace(/ is-idle(?=")/g, ''), seen);
      lines.push(`${pad}  svg ${fnv(inner)} ${String(inner.length)}`);
      return;
    }
    for (const child of node.childNodes) ser(child, depth + 1);
  };
  const html = document.documentElement,
    body = document.body;
  lines.push(
    `lang=${html.lang}`,
    `html=${[...html.classList]
      .filter((c) => c !== 'pod-map')
      .sort()
      .join(' ')}`,
    `body=${[...body.classList].sort().join(' ')}`,
    `title=${document.title}`,
    `theme=${document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content ?? ''}`,
  );
  for (const region of regions) {
    const shallow = region.startsWith('@'),
      sel = shallow ? region.slice(1) : region;
    const els = [...document.querySelectorAll(sel)];
    lines.push(`### ${region} (${String(els.length)})`);
    for (const el of els) {
      if (shallow) tagLine(el, '');
      else ser(el, 0);
    }
  }
  return lines.join('\n') + '\n';
}
