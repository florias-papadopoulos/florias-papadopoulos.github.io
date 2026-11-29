// DocTools, PDF to Word: tables, worked out from where the text sits and the lines drawn around it. Pure, tested in
// test/logic.mjs and test/work.mjs. Text pieces are core/text.js items ({ str, x, y, w, size }, PDF coordinates).
//
// A table here is { kind, box: [x1, y1, x2, y2], R, C, colW: [points], cells: [{ r, c, rs, cs, items }] }:
// R rows and C columns, each cell with its first row and column and how many it spans; kind tells how it was found:
//   "grid":  ruled tables, from drawn horizontal and vertical lines that meet (pdfshapes.js). A cell spans two
//            columns or rows only where the line between them is clearly missing (drawn over less than a fifth).
//   "rules": tables with horizontal rules only (top, middle and bottom rules, as LaTeX's booktabs draws them, so at
//            least three of the same width): the rules give the table's place, the columns come from the gaps lined
//            up in its text.
//   "plain": tables without any lines, from text alone: at least 3 lines in a row, each with at least 2 parts,
//            all with the same gaps between them, and short parts (prose and equations with a number are left alone).
//
//   ruledTables(shapes, items, used, pictures) -> [table]   (adds the items it takes to the Set `used`)
//   ruleTables(shapes, items, used, view, grids) -> [table]   (grids: the ruled tables found already)
//   alignedGrid(lines, opt) -> { cols: [[x1, x2]], cells } or null: the columns of lines whose gaps line up
//   textTables(lines, shapes) -> [{ t: "lines", lines } | { t: "table", table }]: plain tables found in a run of lines
// Labels of plots (text among curves and markers, pdfshapes.js marks) and numbered program lines are not tables.

import { groupLines } from "../core/text.js";

const centerX = (it) => it.x + it.w / 2;
const centerY = (it) => it.y + it.size * 0.3;
const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };

function cluster(values, tol) {
    const s = values.slice().sort((a, b) => a - b), out = [];
    for (const v of s) {
        const last = out[out.length - 1];
        if (last && v - last.max <= tol) { last.max = v; last.sum += v; last.n++; } else out.push({ max: v, sum: v, n: 1 });
    }
    return out.map((c) => c.sum / c.n);
}

function finder(n) {
    const p = Array.from({ length: n }, (_, i) => i);
    const find = (i) => { while (p[i] !== i) { p[i] = p[p[i]]; i = p[i]; } return i; };
    return { find, union: (a, b) => { a = find(a); b = find(b); if (a !== b) p[b] = a; } };
}

// drawings of a plot reaching into a box: curves, slanted lines, markers (pdfshapes.js marks) and short straight
// lines (plots are often drawn as many short lines). Text among them is labels, not a table: a table without
// rules has no drawings in it, a table with rules only its rules (maybe a few shorter ones, as booktabs's cmidrule).
// filled rectangles inside a box that are not whole rows or columns of it (a shaded table row spans the table): bars
const barsIn = (shapes, box) => (shapes.fills || []).filter((f) => f[0] >= box[0] - 1 && f[2] <= box[2] + 1 && f[1] >= box[1] - 1 && f[3] <= box[3] + 1
    && f[2] - f[0] < (box[2] - box[0]) * 0.5 && f[3] - f[1] < (box[3] - box[1]) * 0.8).length;
const marksIn = (shapes, box) => (shapes.marks || []).filter((m) => m[0] < box[2] && m[2] > box[0] && m[1] < box[3] && m[3] > box[1]).length;
function plotIn(shapes, box, most, skip) {
    const inSkip = (x1, y1, x2, y2) => (skip || []).some((b) => x1 >= b[0] - 2 && x2 <= b[2] + 2 && y1 >= b[1] - 2 && y2 <= b[3] + 2);
    const near = (x1, y1, x2, y2) => x1 < box[2] + 6 && x2 > box[0] - 6 && y1 < box[3] + 6 && y2 > box[1] - 6 && !inSkip(x1, y1, x2, y2);
    let n = 0;
    for (const m of shapes.marks || []) if (near(m[0], m[1], m[2], m[3]) && ++n > most) return true;
    for (const h of shapes.h) if (h.x2 - h.x1 < (box[2] - box[0]) * 0.6 && near(h.x1, h.y, h.x2, h.y) && ++n > most) return true;
    for (const v of shapes.v) if (near(v.x, v.y1, v.x, v.y2) && ++n > most) return true;
    return false;
}
const overlapArea = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/* ruled tables */
export function ruledTables(shapes, items, used, pictures) {
    const H = shapes.h.filter((s) => s.x2 - s.x1 >= 6), V = shapes.v.filter((s) => s.y2 - s.y1 >= 4);
    const nh = H.length, uf = finder(nh + V.length);
    for (let i = 0; i < nh; i++) for (let j = 0; j < V.length; j++) {
        const h = H[i], v = V[j];
        if (v.x >= h.x1 - 2 && v.x <= h.x2 + 2 && h.y >= v.y1 - 2 && h.y <= v.y2 + 2) uf.union(i, nh + j);
    }
    const comps = new Map();
    for (let i = 0; i < nh + V.length; i++) {
        const r = uf.find(i);
        if (!comps.has(r)) comps.set(r, { h: [], v: [] });
        if (i < nh) comps.get(r).h.push(H[i]); else comps.get(r).v.push(V[i - nh]);
    }
    const out = [];
    for (const { h, v } of comps.values()) {
        if (h.length < 2 || v.length < 2) continue;
        const box = [Math.min(...h.map((s) => s.x1), ...v.map((s) => s.x)), Math.min(...v.map((s) => s.y1), ...h.map((s) => s.y)),
            Math.max(...h.map((s) => s.x2), ...v.map((s) => s.x)), Math.max(...v.map((s) => s.y2), ...h.map((s) => s.y))];
        if (box[2] - box[0] < 30 || box[3] - box[1] < 10) continue;
        if (pictures.some((p) => overlapArea(p, box) > 0.3 * (box[2] - box[0]) * (box[3] - box[1])) || marksIn(shapes, box) > 4 || barsIn(shapes, box) >= 3) continue; // a chart
        // a table has its frame: a top and a bottom line across it (boxes joined by arrows, a diagram, do not)
        const across = (y) => h.filter((s) => Math.abs(s.y - y) <= 2.5).reduce((n, s) => n + s.x2 - s.x1, 0) >= (box[2] - box[0]) * 0.9;
        if (!across(box[3]) || !across(box[1])) continue;
        const xs = cluster([...v.map((s) => s.x), box[0], box[2]], 2.5);
        const ys = cluster([...h.map((s) => s.y), box[1], box[3]], 2.5).reverse(); // top first
        const C = xs.length - 1, R = ys.length - 1;
        if (R < 2 || C < 2 || R * C > 3000) continue;
        const covV = (x, ya, yb) => {
            let n = 0;
            for (const s of v) if (Math.abs(s.x - x) <= 2.5) n += Math.max(0, Math.min(ya, s.y2) - Math.max(yb, s.y1));
            return n / Math.max(1e-6, ya - yb);
        };
        const covH = (y, xa, xb) => {
            let n = 0;
            for (const s of h) if (Math.abs(s.y - y) <= 2.5) n += Math.max(0, Math.min(xb, s.x2) - Math.max(xa, s.x1));
            return n / Math.max(1e-6, xb - xa);
        };
        // cells join only where the line between them is clearly missing
        const cu = finder(R * C);
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
            if (c < C - 1 && covV(xs[c + 1], ys[r], ys[r + 1]) < 0.2) cu.union(r * C + c, r * C + c + 1);
            if (r < R - 1 && covH(ys[r + 1], xs[c], xs[c + 1]) < 0.2) cu.union(r * C + c, (r + 1) * C + c);
        }
        const groups = new Map();
        for (let k = 0; k < R * C; k++) { const g = cu.find(k); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(k); }
        const cells = [], cellOf = new Array(R * C);
        for (const ks of groups.values()) {
            const rs = ks.map((k) => Math.floor(k / C)), cs = ks.map((k) => k % C);
            const r0 = Math.min(...rs), r1 = Math.max(...rs), c0 = Math.min(...cs), c1 = Math.max(...cs);
            if (ks.length === (r1 - r0 + 1) * (c1 - c0 + 1)) {
                const cell = { r: r0, c: c0, rs: r1 - r0 + 1, cs: c1 - c0 + 1, items: [] };
                cells.push(cell);
                ks.forEach((k) => { cellOf[k] = cell; });
            } else ks.forEach((k) => { const cell = { r: Math.floor(k / C), c: k % C, rs: 1, cs: 1, items: [] }; cells.push(cell); cellOf[k] = cell; });
        }
        const inside = [];
        for (const it of items) {
            if (used.has(it) || !it.str.trim()) continue;
            const x = centerX(it), y = centerY(it);
            if (x < box[0] - 1 || x > box[2] + 1 || y < box[1] - 1 || y > box[3] + 1) continue;
            let r = 0, c = 0;
            while (r < R - 1 && y < ys[r + 1]) r++;
            while (c < C - 1 && x > xs[c + 1]) c++;
            inside.push([it, cellOf[r * C + c]]);
        }
        if (inside.length < 2) continue;
        inside.forEach(([it, cell]) => cell.items.push(it));
        const filled = cells.filter((c) => c.items.length).length;
        if (cells.length < 3 || filled < Math.max(3, cells.length * 0.4)) { cells.forEach((c) => { c.items = []; }); continue; } // not a table: a frame, a diagram
        inside.forEach(([it]) => used.add(it));
        const split = splitRows(cells, R);
        split.cells.sort((a, b) => a.r - b.r || a.c - b.c);
        out.push({ kind: "grid", box, R: split.R, C, colW: xs.slice(1).map((x, k) => x - xs[k]), cells: split.cells });
    }
    return out;
}

// a row of a ruled table without lines between its text lines (a column of numbers under one header): when every
// filled cell of the row has the same text lines, each line becomes a row of its own
function splitRows(cells, R) {
    const out = [];
    let shift = 0;
    for (let r = 0; r < R; r++) {
        const row = cells.filter((c) => c.r === r);
        const span = cells.some((c) => c.r < r && c.r + c.rs > r) || row.some((c) => c.rs > 1);
        const base = (c) => cluster(c.items.map((it) => it.y), 2);
        const filled = row.filter((c) => c.items.length);
        const ys = filled.length ? cluster(filled.flatMap((c) => c.items.map((it) => it.y)), 2).reverse() : [];
        const even = !span && ys.length >= 2 && filled.length >= 2 && filled.every((c) => base(c).length === ys.length);
        if (!even) {
            row.forEach((c) => out.push(Object.assign(c, { r: c.r + shift })));
            continue;
        }
        ys.forEach((y, k) => {
            for (const c of row) {
                const its = c.items.filter((it) => Math.abs(it.y - y) <= 2.5);
                out.push({ r: r + shift + k, c: c.c, rs: 1, cs: c.cs, items: its });
            }
        });
        shift += ys.length - 1;
    }
    // cells that span rows grow with the rows split inside them (none here: split rows never have spans)
    return { cells: out, R: R + shift };
}

/* the columns of lines whose gaps line up (opt.cross: rows that may cross a gap, opt.gap: the narrowest gap, in
   multiples of the text size) */
export function alignedGrid(lines, opt) {
    if (lines.length < 2) return null;
    const size = median(lines.map((l) => l.size)) || 10;
    const L = Math.min(...lines.map((l) => l.x)), R = Math.max(...lines.map((l) => l.end));
    const n = Math.ceil(R - L) + 2;
    const occ = new Int16Array(n);
    const parts = lines.map((l) => {
        // the line's parts: pieces closer than a word gap go together
        const its = l.items.filter((it) => it.str.trim()).sort((a, b) => a.x - b.x);
        const ps = [];
        for (const it of its) {
            const last = ps[ps.length - 1];
            if (last && it.x - last.x2 < size * 0.8) { last.x2 = Math.max(last.x2, it.x + it.w); last.items.push(it); }
            else ps.push({ x1: it.x, x2: it.x + it.w, items: [it] });
        }
        const mask = new Uint8Array(n);
        for (const p of ps) for (let b = Math.floor(p.x1 - L); b <= Math.ceil(p.x2 - L); b++) if (b >= 0 && b < n) mask[b] = 1;
        for (let b = 0; b < n; b++) occ[b] += mask[b];
        return ps;
    });
    const allowed = opt.cross ? Math.floor(lines.length * 0.25) : 0;
    const minGap = Math.max(5, size * (opt.gap || 0.8));
    const gaps = [];
    let start = -1;
    for (let b = 0; b <= n; b++) {
        const free = b < n && occ[b] <= allowed;
        if (free && start < 0) start = b;
        if (!free && start >= 0) {
            if (start > 0 && b < n - 1 && b - start >= minGap) gaps.push([L + start, L + b]);
            start = -1;
        }
    }
    if (!gaps.length) return null;
    const cols = [];
    let x = L;
    for (const g of gaps) { cols.push([x, g[0]]); x = g[1]; }
    cols.push([x, R]);
    const colAt = (px) => { let c = 0; while (c < cols.length - 1 && px >= gaps[c][0]) c++; return c; };
    const cells = [];
    parts.forEach((ps, r) => {
        const row = new Map();
        for (const p of ps) {
            const c0 = colAt(p.x1 + 0.5), c1 = colAt(p.x2 - 0.5);
            const cell = row.get(c0);
            if (cell) { cell.items.push(...p.items); cell.cs = Math.max(cell.cs, c1 - c0 + 1); }
            else row.set(c0, { r, c: c0, rs: 1, cs: c1 - c0 + 1, items: p.items.slice() });
        }
        // a cell that runs into the next column swallows what is there
        const sorted = Array.from(row.values()).sort((a, b) => a.c - b.c);
        for (let k = 0; k < sorted.length; k++) {
            const a = sorted[k];
            while (k + 1 < sorted.length && sorted[k + 1].c < a.c + a.cs) { a.items.push(...sorted[k + 1].items); sorted.splice(k + 1, 1); }
            cells.push(a);
        }
    });
    return { cols, cells, size };
}

function asTable(kind, lines, grid, box) {
    const C = grid.cols.length;
    return { kind, box, R: lines.length, C, colW: grid.cols.map(([a, b], k) => (k < C - 1 ? grid.cols[k + 1][0] : b) - a), cells: grid.cells };
}

/* tables with horizontal rules only */
export function ruleTables(shapes, items, used, view, grids) {
    const pageH = view[3] - view[1];
    const H = shapes.h.filter((s) => s.x2 - s.x1 >= 40);
    // rules of the same width, top first
    const groups = [];
    for (const s of H.slice().sort((a, b) => b.y - a.y)) {
        const g = groups.find((x) => Math.abs(x[0].x1 - s.x1) <= 4 && Math.abs(x[0].x2 - s.x2) <= 4);
        if (g) g.push(s); else groups.push([s]);
    }
    const out = [];
    for (const g of groups) {
        for (let i = 0; i < g.length - 1;) {
            // a run of rules close enough to belong to one table
            let j = i;
            while (j + 1 < g.length && g[j].y - g[j + 1].y < pageH * 0.35) j++;
            // a table has a top, a middle and a bottom rule at least: two rules alone frame a figure or a formula
            if (j - i < 2) { i = j + 1; continue; }
            const box = [g[i].x1 - 2, g[j].y, g[i].x2 + 2, g[i].y];
            const its = items.filter((it) => !used.has(it) && it.str.trim() && centerX(it) > box[0] && centerX(it) < box[2] && centerY(it) > box[1] && centerY(it) < box[3]);
            const lines = groupLines(its.slice().sort((a, b) => b.y - a.y || a.x - b.x));
            const grid = lines.length >= 2 ? alignedGrid(lines, { cross: true, gap: 0.8 }) : null;
            const multi = grid ? lines.filter((l, r) => grid.cells.filter((c) => c.r === r).length >= 2).length : 0;
            if (grid && multi >= Math.max(2, lines.length * 0.5) && !plotIn(shapes, box, 8, (grids || []).map((t) => t.box)) && !listing(grid)) {
                its.forEach((it) => used.add(it));
                out.push(asTable("rules", lines, grid, box));
            }
            i = j + 1;
        }
    }
    return out;
}

/* tables without lines, inside a run of lines (one column) */
const NUMBERED = /^\(?\d+(\.\d+)*\)?$/;
const BULLET = /^[•◦▪‣–—*\-·]$/;

function partsOf(l) {
    const its = l.items.filter((it) => it.str.trim()).sort((a, b) => a.x - b.x);
    let n = its.length ? 1 : 0;
    for (let k = 1; k < its.length; k++) if (its[k].x - (its[k - 1].x + its[k - 1].w) > Math.max(l.size * 1.1, 8)) n++;
    return n;
}

// numbered lines of a program or an algorithm: the first column counts up 1, 2, 3 (maybe with a colon)
function listing(grid) {
    const first = grid.cells.filter((c) => c.c === 0).map((c) => c.items.map((it) => it.str).join("").trim());
    const nums = first.map((t) => (/^\d+:?$/.test(t) ? parseInt(t, 10) : NaN));
    return nums.length >= 3 && nums.filter((x, k) => k && x === nums[k - 1] + 1).length >= nums.length * 0.6;
}

function plainOk(run, grid, shapes) {
    if (!grid || grid.cols.length < 2 || listing(grid)) return false;
    const its = run.flatMap((l) => l.items);
    if (plotIn(shapes, [Math.min(...its.map((t) => t.x)), Math.min(...its.map((t) => t.y)), Math.max(...its.map((t) => t.x + t.w)), Math.max(...its.map((t) => t.y + t.size))], 2)) return false;
    const byRow = run.map((_, r) => grid.cells.filter((c) => c.r === r));
    if (byRow.some((cs) => cs.length < 2)) return false;
    const texts = grid.cells.map((c) => c.items.map((it) => it.str).join(" ").trim());
    // equations set one under the other (x = ..., a + b ∈ F): mathematics, not a table
    const rel = /[=\u2208\u2200\u2203\u2261\u2264\u2265\u2192\u21d2\u2260]/;
    if (byRow.filter((cs) => cs.some((c) => rel.test(c.items.map((it) => it.str).join("")))).length >= byRow.length * 0.5) return false;
    // a matrix or other mathematics set in pieces: cells without any letter or digit, or bracket pieces
    if (texts.filter((t) => !/[\p{L}\p{N}]/u.test(t)).length > texts.length * 0.15) return false;
    if (texts.some((t) => /[\u239b-\u23b3\u2225\u2211\u220f\u222b]/.test(t))) return false;
    if (texts.reduce((n, t) => n + t.length, 0) / texts.length > 30) return false; // prose, not a table
    for (let c = 0; c < grid.cols.length; c++) {
        const col = grid.cells.filter((x) => x.c === c).map((x) => x.items.map((it) => it.str).join("").trim());
        if (col.length && col.every((t) => NUMBERED.test(t)) && c === grid.cols.length - 1) return false; // equation numbers
        if (col.length && col.every((t) => BULLET.test(t)) && c === 0) return false; // a list
    }
    const size = median(run.map((l) => l.size));
    if (run.some((l) => Math.abs(l.size - size) > size * 0.15)) return false;
    for (let k = 1; k < run.length; k++) if (run[k - 1].y - run[k].y > size * 3 || run[k - 1].y - run[k].y < size * 0.5) return false;
    return true;
}

export function textTables(lines, shapes) {
    const out = [];
    let text = [];
    const flushText = () => { if (text.length) out.push({ t: "lines", lines: text }); text = []; };
    let i = 0;
    while (i < lines.length) {
        let j = i;
        while (j < lines.length && partsOf(lines[j]) >= 2) j++;
        let best = null;
        if (j - i >= 3) {
            // the longest run from i that makes a table
            for (let end = j; end - i >= 3 && !best; end--) {
                const run = lines.slice(i, end);
                const grid = alignedGrid(run, { cross: false, gap: 1.0 });
                if (plainOk(run, grid, shapes)) best = { run, grid };
            }
        }
        if (best) {
            flushText();
            const its = best.run.flatMap((l) => l.items);
            const box = [Math.min(...its.map((t) => t.x)), Math.min(...its.map((t) => t.y)), Math.max(...its.map((t) => t.x + t.w)), Math.max(...its.map((t) => t.y + t.size))];
            out.push({ t: "table", table: asTable("plain", best.run, best.grid, box) });
            i += best.run.length;
        } else {
            text.push(lines[i]);
            i++;
        }
    }
    flushText();
    return out;
}
