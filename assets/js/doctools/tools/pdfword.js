// DocTools, PDF to Word: the pure part (no browser needed, tested in test/logic.mjs).
//   paragraphs(lines) -> [{ top, size, runs: [{ text, b, i, size, family, sup }] }]: lines (core/text.js
//       groupLines, of pageItems with fonts) joined into paragraphs: a new one after a bigger gap, a change of size,
//       an indented first line, or a line that ended well before the others. Lines may carry a column (l.col): the
//       measures are then per column, and a paragraph can go on from the bottom of one column to the top of the next
//   lineRuns(line, size), mainSize(items): the styled runs of one line, the size most of its letters have
//   headingLevels(paras) -> Map(size -> 1..3): sizes clearly bigger than the body text, biggest first
//   imageBoxes(fnArray, argsArray, OPS) -> [[x1, y1, x2, y2]]: where pictures are drawn on a page (PDF coordinates),
//       from pdf.js's operator list

const mul = (A, B) => [
    A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1],
    A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5],
];

export function imageBoxes(fns, args, OPS) {
    let m = [1, 0, 0, 1, 0, 0];
    const stack = [], out = [];
    for (let k = 0; k < fns.length; k++) {
        const f = fns[k], a = args[k];
        if (f === OPS.save) stack.push(m);
        else if (f === OPS.restore) m = stack.pop() || m;
        else if (f === OPS.transform) m = mul(m, a);
        else if (f === OPS.paintFormXObjectBegin) { stack.push(m); if (a && a[0]) m = mul(m, a[0]); }
        else if (f === OPS.paintFormXObjectEnd) m = stack.pop() || m;
        else if (f === OPS.paintImageXObject || f === OPS.paintInlineImageXObject) {
            const xs = [m[4], m[0] + m[4], m[2] + m[4], m[0] + m[2] + m[4]];
            const ys = [m[5], m[1] + m[5], m[3] + m[5], m[1] + m[3] + m[5]];
            out.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
        }
    }
    // the same picture drawn twice at the same place counts once
    return out.filter((b, k) => out.findIndex((c) => c.every((v, j) => Math.abs(v - b[j]) < 0.5)) === k);
}

// the size most of a line's letters have
export function mainSize(items) {
    const n = new Map();
    for (const it of items) n.set(Math.round(it.size * 2) / 2, (n.get(Math.round(it.size * 2) / 2) || 0) + it.str.length);
    let best = 0, size = items[0].size;
    for (const [s, c] of n) if (c > best) { best = c; size = s; }
    return size;
}

export function lineRuns(line, size) {
    const runs = [];
    let end = null;
    for (const it of line.items) {
        let text = it.str;
        if (end !== null && it.x - end > it.size * 0.15 && !/^\s/.test(text)) text = " " + text;
        end = it.x + it.w;
        const sup = it.size < size * 0.8 && it.y > line.y + size * 0.2;
        const run = { text, b: !!it.bold, i: !!it.italic, size: sup ? size : it.size, family: it.family, sup };
        const last = runs[runs.length - 1];
        if (last && last.b === run.b && last.i === run.i && last.sup === run.sup && Math.abs(last.size - run.size) < 0.3 && last.family === run.family) last.text += text;
        else runs.push(run);
    }
    return runs;
}

export function paragraphs(lines) {
    const out = [];
    let cur = null, prev = null;
    // widest line and left edge per column (l.col, set by pdfcolumns.js; 0 without columns)
    const stats = new Map();
    for (const l of lines) {
        const st = stats.get(l.col || 0) || { widest: 0, left: Infinity };
        st.widest = Math.max(st.widest, l.end - l.x);
        st.left = Math.min(st.left, l.x);
        stats.set(l.col || 0, st);
    }
    for (const l of lines) {
        const size = mainSize(l.items);
        const runs = lineRuns(l, size);
        if (!runs.length) continue;
        let fresh = !cur;
        if (cur && prev) {
            const ps = stats.get(prev.col || 0), ls = stats.get(l.col || 0);
            const shortPrev = prev.end - prev.x < ps.widest - size * 6 && prev.x - ps.left < size * 2;
            const sameCol = (prev.col || 0) === (l.col || 0);
            const gap = prev.y - l.y;
            // a paragraph may go on at the top of the next column: then only the size, an indent or a short last
            // line end it
            fresh = Math.abs(size - cur.size) > cur.size * 0.12 || shortPrev
                || (sameCol ? gap > Math.max(prev.size, size) * 1.6 || gap < -size || l.x - prev.x > size * 1.2 : l.x - ls.left > size * 1.2);
        }
        if (fresh) {
            cur = { top: l.y + size, size, runs: [] };
            out.push(cur);
        } else {
            // join with the line before: a hyphen at the end of a line followed by a small letter is a broken word
            const last = cur.runs[cur.runs.length - 1];
            if (/[a-zà-ÿα-ω]-$/i.test(last.text) && /^[a-zà-ÿα-ω]/.test(runs[0].text)) last.text = last.text.slice(0, -1);
            else if (!/\s$/.test(last.text)) runs[0].text = " " + runs[0].text.replace(/^\s+/, "");
        }
        for (const r of runs) {
            const last = cur.runs[cur.runs.length - 1];
            if (last && last.b === r.b && last.i === r.i && last.sup === r.sup && Math.abs(last.size - r.size) < 0.3 && last.family === r.family) last.text += r.text;
            else cur.runs.push(r);
        }
        prev = Object.assign({}, l, { size });
    }
    return out;
}

export function headingLevels(paras) {
    const count = new Map();
    for (const p of paras) for (const r of p.runs) {
        const s = Math.round(r.size * 2) / 2;
        count.set(s, (count.get(s) || 0) + r.text.length);
    }
    let body = 0, best = -1;
    for (const [s, c] of count) if (c > best) { best = c; body = s; }
    const big = new Set();
    for (const p of paras) {
        const len = p.runs.reduce((n, r) => n + r.text.length, 0);
        const s = Math.round(p.size * 2) / 2;
        if (s >= body * 1.15 && len > 0 && len < 200) big.add(s);
    }
    const levels = new Map();
    Array.from(big).sort((a, b) => b - a).forEach((s, k) => levels.set(s, Math.min(3, k + 1)));
    return levels;
}
