// DocTools: page ranges as people write them ("1-3, 7, 9-"). Pure, tested in test/logic.mjs.
//   parseRanges(text, pageCount) -> { ranges: [[first, last], ...] } (1-based, inclusive) or { error: "..." }
//   everyN(pageCount, n) / perPage(pageCount) -> ranges
//   pagesOf(ranges) -> [1-based page numbers] in the order written
//   rangeName(range) -> "page-7" or "pages-1-3" (for file names)

export function parseRanges(text, n) {
    const src = String(text || "")
        .replace(/[‐-―−]/g, "-") // the dashes a keyboard or a phone may put in
        .replace(/\s*-\s*/g, "-")
        .trim();
    if (!src) return { error: "Write the pages you want, for example 1-3, 7." };
    const ranges = [];
    for (const tok of src.split(/[\s,;]+/)) {
        if (!tok) continue;
        const m = /^(\d+)?(-)?(\d+)?$/.exec(tok);
        if (!m || (!m[1] && !m[3]) || (!m[2] && m[3])) return { error: `"${tok}" is not a page or a range like 2-5.` };
        const a = m[1] ? +m[1] : 1;
        const b = m[2] ? (m[3] ? +m[3] : n) : a;
        if (a < 1 || b < 1) return { error: "Pages start at 1." };
        if (a > n || b > n) return { error: `Page ${Math.max(a, b)} does not exist: this PDF has ${n} page${n === 1 ? "" : "s"}.` };
        if (a > b) return { error: `In ${a}-${b}, write the first page first (${b}-${a}).` };
        ranges.push([a, b]);
    }
    if (!ranges.length) return { error: "Write the pages you want, for example 1-3, 7." };
    return { ranges };
}

export function everyN(n, k) {
    k = Math.max(1, Math.floor(k) || 1);
    const out = [];
    for (let a = 1; a <= n; a += k) out.push([a, Math.min(n, a + k - 1)]);
    return out;
}

export const perPage = (n) => everyN(n, 1);

export function pagesOf(ranges) {
    const out = [];
    for (const [a, b] of ranges) for (let p = a; p <= b; p++) out.push(p);
    return out;
}

export const rangeName = ([a, b]) => (a === b ? `page-${a}` : `pages-${a}-${b}`);
