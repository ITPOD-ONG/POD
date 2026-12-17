// The learning map's markup, normalized for comparison with the prototype (prototype/index.html, now archived).
// Runs in the page. Angular's traces are removed: the <pod-*> elements, which add no box (display: contents), and
// their attributes. Classes, attributes and inline style declarations are sorted, generated SVG ids (dg…, ab…) are
// renumbered in order of appearance, whitespace-only text is dropped, and each SVG's markup is kept as a fingerprint
// (FNV-1a of its normalized markup, and its length). Document state is listed first.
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
  const ser = (node: Node, depth: number) => {
    const pad = '  '.repeat(depth);
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node as Text).data;
      if (!/^\s*$/.test(text)) lines.push(pad + JSON.stringify(text));
      return;
    }
    if (!(node instanceof Element)) return;
    const tag = node.tagName.toLowerCase();
    if (tag.startsWith('pod-')) {
      for (const child of node.childNodes) ser(child, depth);
      return;
    }
    const attrs = [...node.attributes]
      .filter((a) => !/^(_ng|ng-|pod-)/.test(a.name))
      .map((a) => {
        let v = a.value;
        if (a.name === 'class') v = v.split(/\s+/).filter(Boolean).sort().join(' ');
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
    if (tag === 'svg') {
      const inner = ids(node.innerHTML.replace(/\s+/g, ' '), seen);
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
  for (const sel of regions) {
    const els = [...document.querySelectorAll(sel)];
    lines.push(`### ${sel} (${String(els.length)})`);
    for (const el of els) ser(el, 0);
  }
  return lines.join('\n') + '\n';
}
