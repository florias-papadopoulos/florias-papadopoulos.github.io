// DocTools, PDF to Word: the reading order of a page, with its columns, tables and pictures. Pure, tested in
// test/logic.mjs and test/work.mjs.
//   findColumns(frags, why?) -> [{ a, b, zones: [[y1, y2]] }]: the gaps between columns (none, one or two), from a
//       to b, and the stretches of the page where they hold: a band of whitespace with lines of prose on both sides
//       that start at the same place (a table's gaps have short parts, a page of prose has no such band), together
//       at least 30% of the page's text. `why`, an array, collects the reasons a gap was turned down (for tests).
//   drawings(shapes, items, used) -> [[x1, y1, x2, y2]]: plots and diagrams drawn with lines, to cut out as pictures
//   layoutPage(items, shapes, view) -> [{ t: "lines", lines } | { t: "table", table } | { t: "img", box }] in
//       reading order: text above or below the columns that crosses them (a title, an abstract, a wide figure or
//       table) stays where it is; between two such parts, the left column top to bottom, then the next.
//       Lines carry their column (l.col) for pdfword.js paragraphs(). items: core/text.js items; shapes: pdfshapes.js;
//       view: the page's box [x1, y1, x2, y2].

import { groupLines } from "../core/text.js";
import { ruledTables, ruleTables, textTables } from "./pdftables.js";

const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const chars = (f) => f.items.reduce((n, it) => n + it.str.length, 0);

// lines cut where two pieces are far apart (the gap between columns is wider than any word gap)
export function fragments(lines) {
    const out = [];
    for (const l of lines) {
        const its = l.items.slice().sort((a, b) => a.x - b.x);
        let cur = null;
        for (const it of its) {
            if (cur && it.x - cur.end > Math.max(l.size * 1.2, 8)) cur = null;
            if (!cur) { cur = { x: it.x, end: it.x + it.w, y: l.y, size: l.size, items: [] }; out.push(cur); }
            cur.items.push(it);
            cur.end = Math.max(cur.end, it.x + it.w);
        }
    }
    return out;
}

const top = (f) => Math.max(...f.items.map((it) => it.y + it.size * 0.8));
const bottom = (f) => Math.min(...f.items.map((it) => it.y - it.size * 0.2));

function sideOk(side, all, zoneH, why) {
    const no = (r) => { if (why) why.push(r); return false; };
    if (side.length < Math.max(4, all * 0.1)) return no("few " + side.length + "/" + all);
    if (Math.max(...side.map(top)) - Math.min(...side.map(bottom)) < zoneH * 0.5) return no("short");
    // mostly prose: half of the side's letters are in lines of 20 letters or more (a table's parts are short)
    const total = side.reduce((n, f) => n + chars(f), 0);
    const prose = side.filter((f) => chars(f) >= 20);
    if (prose.reduce((n, f) => n + chars(f), 0) < total * 0.5) return no("not prose");
    // most lines of prose start at the same place (the column's left edge)
    const starts = new Map();
    for (const f of prose) { const k = Math.round(f.x / 2); starts.set(k, (starts.get(k) || 0) + 1); }
    let best = 0;
    for (const [k, n] of starts) best = Math.max(best, n + (starts.get(k - 1) || 0) + (starts.get(k + 1) || 0));
    return best >= prose.length * 0.3 || no("ragged " + best + "/" + prose.length);
}

// the stretches of the page (y ranges) where the gap a..b is a column gap: nothing crosses it there, and both sides
// hold columns of prose. Lines that cross it (a title, an abstract, an algorithm, a wide caption) end a stretch.
function zonesOf(text, narrow, a, b, textH, why) {
    const lo = Math.min(...text.map(bottom)), hi = Math.max(...text.map(top));
    const block = text.filter((f) => f.x < a - 1 && f.end > b + 1).map((f) => [bottom(f), top(f)]).sort((x, y) => x[0] - y[0]);
    // the first and last stretches reach to the edge of the page (pictures above or below the text belong there)
    const free = [];
    let y = -Infinity;
    for (const [y1, y2] of block) { if (y1 > y) free.push([y, y1]); y = Math.max(y, y2); }
    free.push([y, Infinity]);
    const zones = [];
    for (const [z1, z2] of free) {
        const y1 = Math.max(z1, lo), y2 = Math.min(z2, hi);
        if (y2 - y1 < textH * 0.12) continue;
        const inZ = (f) => (top(f) + bottom(f)) / 2 > y1 && (top(f) + bottom(f)) / 2 < y2;
        const zn = narrow.filter(inZ);
        if (sideOk(zn.filter((f) => f.end <= a + 1), zn.length, y2 - y1, why) && sideOk(zn.filter((f) => f.x >= b - 1), zn.length, y2 - y1, why)) zones.push([z1, z2]);
    }
    return zones;
}

export function findColumns(frags, why) {
    // the gap is looked for among lines of text; short pieces (formulas, labels in figures, code) may cross it
    const text = frags.filter((f) => chars(f) >= 12);
    if (text.length < 12) return [];
    const L = Math.min(...text.map((f) => f.x)), R = Math.max(...text.map((f) => f.end)), W = R - L;
    if (W < 200) return [];
    const narrow = text.filter((f) => f.end - f.x < W * 0.62);
    if (narrow.length < text.length * 0.4 || narrow.length < 12) { if (why) why.push("wide lines " + narrow.length + "/" + text.length); return []; }
    const size = median(text.map((f) => f.size)) || 10;
    const textTop = Math.max(...text.map(top)), textBottom = Math.min(...text.map(bottom)), textH = textTop - textBottom;
    const n = Math.ceil(W) + 1, occ = new Int16Array(n);
    for (const f of narrow) for (let b = Math.max(0, Math.floor(f.x - L)); b <= Math.min(n - 1, Math.ceil(f.end - L)); b++) occ[b]++;
    // candidate gaps: few lines cross them (those that do are above or below the columns, found by zonesOf)
    const allowed = Math.max(2, Math.floor(narrow.length * 0.25));
    const lo = Math.floor(W * 0.12), hi = Math.ceil(W * 0.88), minGap = Math.max(6, size * 0.6);
    const gaps = [];
    let s = -1;
    for (let b = lo; b <= hi; b++) {
        const free = b < hi && occ[b] <= allowed;
        if (free && s < 0) s = b;
        if (!free && s >= 0) {
            if (b - s >= minGap) {
                // the clearest part of the run: where the fewest lines cross
                let m = Infinity;
                for (let k = s; k < b; k++) m = Math.min(m, occ[k]);
                let k1 = s; while (occ[k1] > m) k1++;
                let k2 = b - 1; while (occ[k2] > m) k2--;
                if (k2 + 1 - k1 >= minGap) gaps.push([L + k1, L + k2 + 1]); else gaps.push([L + s, L + b]);
            }
            s = -1;
        }
    }
    if (why) why.push("text " + text.length + " narrow " + narrow.length + " gaps " + JSON.stringify(gaps.map((g) => g.map(Math.round))));
    const out = [];
    for (const [a, b] of gaps) {
        const zones = zonesOf(text, narrow, a, b, textH, why);
        const h = zones.reduce((t, z) => t + Math.min(z[1], textTop) - Math.max(z[0], textBottom), 0);
        if (h >= textH * 0.3) out.push({ a, b, zones, h });
    }
    // at most three columns: the two gaps with the most column text
    return out.sort((x, y) => y.h - x.h).slice(0, 2).sort((x, y) => x.a - y.a);
}

// a column number, or -1 for something that goes across the columns: it crosses a gap, or it lies outside the
// stretches where the page has columns
function columnOf(gutters, x1, x2, yMid, wide) {
    const live = gutters.filter((g) => g.zones.some((z) => yMid > z[0] && yMid < z[1]));
    if (!live.length) return -1;
    for (const g of live) if (x1 < g.a - 1 && x2 > g.b + 1 && wide) return -1;
    let c = 0;
    for (const g of gutters) if (live.indexOf(g) >= 0 && (x1 + x2) / 2 > g.b) c++;
    return c;
}

// pieces at the same height in one column make one line again
function rejoin(frags, col) {
    const out = [];
    for (const f of frags) {
        const last = out[out.length - 1];
        if (last && Math.abs(last.y - f.y) < Math.max(last.size, f.size) * 0.5) {
            last.items.push(...f.items);
            last.x = Math.min(last.x, f.x);
            last.end = Math.max(last.end, f.end);
            last.size = Math.max(last.size, f.size);
        } else out.push({ y: f.y, x: f.x, end: f.end, size: f.size, items: f.items.slice(), col });
    }
    out.forEach((l) => l.items.sort((a, b) => a.x - b.x));
    return out;
}

// drawings made of lines (plots, charts, diagrams): where many marks (pdfshapes.js) lie close together. The region
// takes in the lines and the small text touching it (axes, ticks, labels), so it can be cut out of the page as one
// picture; captions stay text. Returns [[x1, y1, x2, y2]] and adds the text it takes to `used`.
export function drawings(shapes, items, used) {
    const marks = shapes.marks || [];
    if (marks.length < 12) return [];
    const G = 8, cells = new Map(), key = (i, j) => i + "," + j;
    for (const m of marks) {
        for (let i = Math.floor(m[0] / G); i <= Math.floor(m[2] / G); i++) for (let j = Math.floor(m[1] / G); j <= Math.floor(m[3] / G); j++) {
            const k = key(i, j);
            cells.set(k, (cells.get(k) || 0) + 1);
            if (cells.size > 40000) return [];
        }
    }
    const seen = new Set(), out = [];
    for (const k of cells.keys()) {
        if (seen.has(k)) continue;
        // the cells joined to this one (touching, or one cell apart)
        const stack = [k], comp = [];
        seen.add(k);
        while (stack.length) {
            const c = stack.pop();
            comp.push(c);
            const [i, j] = c.split(",").map(Number);
            for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) {
                const n = key(i + di, j + dj);
                if (cells.has(n) && !seen.has(n)) { seen.add(n); stack.push(n); }
            }
        }
        const ij = comp.map((c) => c.split(",").map(Number));
        const box = [Math.min(...ij.map((x) => x[0])) * G, Math.min(...ij.map((x) => x[1])) * G, (Math.max(...ij.map((x) => x[0])) + 1) * G, (Math.max(...ij.map((x) => x[1])) + 1) * G];
        const n = marks.filter((m) => (m[0] + m[2]) / 2 >= box[0] && (m[0] + m[2]) / 2 <= box[2] && (m[1] + m[3]) / 2 >= box[1] && (m[1] + m[3]) / 2 <= box[3]).length;
        if (n < 12 || box[2] - box[0] < 40 || box[3] - box[1] < 30) continue;
        // its axes and frames, then the small text that touches it (three rounds, so tick labels and axis titles join)
        for (const hs of shapes.h) if (hs.x1 >= box[0] - 12 && hs.x2 <= box[2] + 12 && hs.y >= box[1] - 12 && hs.y <= box[3] + 12) { box[0] = Math.min(box[0], hs.x1); box[2] = Math.max(box[2], hs.x2); box[1] = Math.min(box[1], hs.y); box[3] = Math.max(box[3], hs.y); }
        for (const vs of shapes.v) if (vs.x >= box[0] - 12 && vs.x <= box[2] + 12 && vs.y1 >= box[1] - 12 && vs.y2 <= box[3] + 12) { box[0] = Math.min(box[0], vs.x); box[2] = Math.max(box[2], vs.x); box[1] = Math.min(box[1], vs.y1); box[3] = Math.max(box[3], vs.y2); }
        for (let round = 0; round < 3; round++) {
            for (const it of items) {
                if (used.has(it) || !it.str.trim() || /^(Fig(ure)?|Table)\b/i.test(it.str.trim())) continue;
                const b = [it.x, it.y - it.size * 0.25, it.x + it.w, it.y + it.size * 0.85];
                if (b[0] > box[2] + 3 || b[2] < box[0] - 3 || b[1] > box[3] + 3 || b[3] < box[1] - 3) continue;
                if (b[2] - b[0] > (box[2] - box[0]) * 1.2) continue; // a line of text running past it
                used.add(it);
                box[0] = Math.min(box[0], b[0]); box[1] = Math.min(box[1], b[1]); box[2] = Math.max(box[2], b[2]); box[3] = Math.max(box[3], b[3]);
            }
        }
        out.push(box.map((v, k) => v + (k < 2 ? -6 : 6))); // a margin: turned labels (an axis title) are not measured
    }
    return out;
}

export function layoutPage(items, shapes, view) {
    const area = (view[2] - view[0]) * (view[3] - view[1]);
    const hasText = items.some((it) => it.str.trim());
    const pictures = shapes.images.filter((b) => {
        const w = b[2] - b[0], h = b[3] - b[1];
        if (w < 16 || h < 16) return false; // bullets, rules and other small marks
        return !(hasText && w * h > area * 0.85); // a background behind the text
    });
    const used = new Set();
    const grids = ruledTables(shapes, items, used, pictures);
    // drawings made of lines become pictures too, with their labels (not where a table is)
    for (const d of drawings(shapes, items.filter((it) => !used.has(it)), used)) {
        if (!grids.some((t) => t.box[0] < d[2] && t.box[2] > d[0] && t.box[1] < d[3] && t.box[3] > d[1])) pictures.push(d);
    }
    const tables = grids.concat(ruleTables(shapes, items, used, view, grids));
    const lines = groupLines(items.filter((it) => !used.has(it)));
    const frags = fragments(lines);
    const gutters = findColumns(frags);

    // blocks: tables and pictures, with the place their top edge has
    const blocks = tables.map((t) => ({ t: "table", table: t, top: t.box[3], x1: t.box[0], x2: t.box[2] }))
        .concat(pictures.map((b) => ({ t: "img", box: b, top: b[3], x1: b[0], x2: b[2] })));
    const out = [];
    const pushLines = (ls) => {
        for (const part of textTables(ls, shapes)) {
            const last = out[out.length - 1];
            if (part.t === "lines" && last && last.t === "lines") last.lines.push(...part.lines);
            else out.push(part.t === "lines" ? { t: "lines", lines: part.lines.slice() } : part);
        }
    };
    // pictures or tables side by side (tops a few points apart) go left to right
    const sideBySide = (list) => {
        for (let k = 0; k + 1 < list.length; k++) {
            const a = list[k], b = list[k + 1];
            if (a.t !== "frag" && b.t !== "frag" && Math.abs(a.top - b.top) < 8 && b.x1 < a.x1) { list[k] = b; list[k + 1] = a; k = Math.max(-1, k - 2); }
        }
        return list;
    };
    if (!gutters.length) {
        // one column: the PDF's own order of lines, each table or picture before the first line below its top
        const rest = sideBySide(blocks.slice().sort((a, b) => b.top - a.top));
        let run = [];
        for (const l of lines) {
            while (rest.length && rest[0].top > l.y + l.size * 0.8) { if (run.length) { pushLines(run); run = []; } out.push(rest.shift()); }
            run.push(Object.assign(l, { col: 0 }));
        }
        if (run.length) pushLines(run);
        out.push(...rest);
        return out;
    }
    const all = frags.map((f) => ({ t: "frag", f, top: top(f), y: f.y, x1: f.x, x2: f.end })).concat(blocks);
    all.sort((a, b) => b.top - a.top);
    const buckets = gutters.map(() => []).concat([[]]);
    const flush = () => {
        buckets.forEach((bk, c) => {
            sideBySide(bk);
            let run = [];
            const done = () => { if (run.length) pushLines(rejoin(run, c)); run = []; };
            for (const b of bk) { if (b.t === "frag") run.push(b.f); else { done(); out.push(b); } }
            done();
            bk.length = 0;
        });
    };
    // something crossing a gap goes across the columns when it is wide, or above or below all the columns' text
    // (a short title, a page number); a short piece in the middle (a formula sticking out) stays in its column
    const mid = (b) => (b.t === "frag" ? (top(b.f) + bottom(b.f)) / 2 : b.t === "table" ? (b.table.box[1] + b.table.box[3]) / 2 : (b.box[1] + b.box[3]) / 2);
    const inCols = all.filter((b) => b.t === "frag" && columnOf(gutters, b.x1, b.x2, mid(b), true) >= 0 && chars(b.f) >= 12);
    const colTop = Math.max(...inCols.map((b) => b.top)), colBottom = Math.min(...inCols.map((b) => bottom(b.f)));
    const W = Math.max(...all.map((b) => b.x2)) - Math.min(...all.map((b) => b.x1));
    for (const b of all) {
        const wide = b.t !== "frag" || b.x2 - b.x1 >= W * 0.2 || b.top > colTop + 1 || b.top < colBottom;
        const c = columnOf(gutters, b.x1, b.x2, mid(b), wide);
        if (c >= 0) { buckets[c].push(b); continue; }
        flush();
        if (b.t === "frag") pushLines(rejoin([b.f], "wide"));
        else out.push(b);
    }
    flush();
    return out;
}
