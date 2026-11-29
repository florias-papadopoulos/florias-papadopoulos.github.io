// DocTools, PDF to Word: what a page draws besides its text, from pdf.js's operator list. Pure, tested in
// test/logic.mjs and test/work.mjs.
//   pageShapes(fnArray, argsArray, OPS) -> { images, h: [{ x1, x2, y }], v: [{ x, y1, y2 }], marks, fills }
//       pictures (PDF coordinates, y up) and the straight horizontal and vertical lines: stroked lines and the
//       edges of stroked rectangles, and filled rectangles thin enough to be lines (how many programs draw table
//       rules). Clipping paths and filled shapes (backgrounds, letters drawn as paths) are not lines.
//       Lines that touch or overlap on the same row or column are joined. images and marks are boxes
//       [x1, y1, x2, y2]: marks are the drawings that are neither straight rules nor rectangles (curves, slanted
//       lines, markers: what plots are made of), so that labels of a plot are not taken for a table; fills are the
//       filled rectangles that are not thin (backgrounds, shaded cells, the bars of a bar chart).

const mul = (A, B) => [
    A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1],
    A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5],
];
const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

const THIN = 2.5;  // a filled rectangle at most this thick (points) is a line
const MIN = 2;     // shorter lines are marks, not rules

// the subpaths of pdf.js path data (DrawOPS: 0 moveTo, 1 lineTo, 2 curveTo, 3 quadraticCurveTo, 4 closePath)
function subpaths(data, m) {
    const out = [];
    let cur = null;
    for (let i = 0; i < data.length;) {
        const op = data[i++];
        if (op === 0) { cur = { pts: [apply(m, data[i], data[i + 1])], curved: false, closed: false }; out.push(cur); i += 2; }
        else if (op === 1) { if (cur) cur.pts.push(apply(m, data[i], data[i + 1])); i += 2; }
        else if (op === 2) { if (cur) { cur.curved = true; cur.pts.push(apply(m, data[i + 4], data[i + 5])); } i += 6; }
        else if (op === 3) { if (cur) { cur.curved = true; cur.pts.push(apply(m, data[i + 2], data[i + 3])); } i += 4; }
        else if (op === 4) { if (cur) cur.closed = true; }
        else break;
    }
    return out;
}

function addSeg(h, v, a, b) {
    const dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]);
    if (dy < 0.5 && dx >= MIN) h.push({ x1: Math.min(a[0], b[0]), x2: Math.max(a[0], b[0]), y: (a[1] + b[1]) / 2 });
    else if (dx < 0.5 && dy >= MIN) v.push({ x: (a[0] + b[0]) / 2, y1: Math.min(a[1], b[1]), y2: Math.max(a[1], b[1]) });
}

// an axis-aligned rectangle (4 corners, maybe the first repeated), as [x1, y1, x2, y2], else null
function rectOf(sp) {
    let pts = sp.pts;
    if (sp.curved) return null;
    if (pts.length === 5 && Math.hypot(pts[4][0] - pts[0][0], pts[4][1] - pts[0][1]) < 0.5) pts = pts.slice(0, 4);
    if (pts.length !== 4) return null;
    for (let k = 0; k < 4; k++) {
        const a = pts[k], b = pts[(k + 1) % 4];
        if (Math.abs(a[0] - b[0]) > 0.5 && Math.abs(a[1] - b[1]) > 0.5) return null;
    }
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function joinH(list) {
    list.sort((a, b) => a.y - b.y || a.x1 - b.x1);
    const out = [];
    for (const s of list) {
        const last = out[out.length - 1];
        if (last && Math.abs(last.y - s.y) <= 1 && s.x1 <= last.x2 + 1.5) last.x2 = Math.max(last.x2, s.x2);
        else out.push(Object.assign({}, s));
    }
    return out;
}
function joinV(list) {
    list.sort((a, b) => a.x - b.x || a.y1 - b.y1);
    const out = [];
    for (const s of list) {
        const last = out[out.length - 1];
        if (last && Math.abs(last.x - s.x) <= 1 && s.y1 <= last.y2 + 1.5) last.y2 = Math.max(last.y2, s.y2);
        else out.push(Object.assign({}, s));
    }
    return out;
}

export function pageShapes(fns, args, OPS) {
    let m = [1, 0, 0, 1, 0, 0];
    const stack = [], images = [], h = [], v = [], marks = [], fills = [];
    const STROKE = new Set([OPS.stroke, OPS.closeStroke]);
    const FILL = new Set([OPS.fill, OPS.eoFill]);
    const BOTH = new Set([OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
    for (let k = 0; k < fns.length; k++) {
        const f = fns[k], a = args[k];
        if (f === OPS.save) stack.push(m);
        else if (f === OPS.restore) m = stack.pop() || m;
        else if (f === OPS.transform) m = mul(m, a);
        else if (f === OPS.paintFormXObjectBegin) { stack.push(m); if (a && a[0]) m = mul(m, a[0]); }
        else if (f === OPS.paintFormXObjectEnd) m = stack.pop() || m;
        else if (f === OPS.paintImageXObject || f === OPS.paintInlineImageXObject) {
            const c = [apply(m, 0, 0), apply(m, 1, 0), apply(m, 0, 1), apply(m, 1, 1)];
            const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
            images.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
        } else if (f === OPS.constructPath && a) {
            const paint = a[0], data = a[1] && a[1][0];
            if (!data || !(STROKE.has(paint) || FILL.has(paint) || BOTH.has(paint))) continue; // clipping, or no path
            for (const sp of subpaths(data, m)) {
                const r = rectOf(sp);
                if (r && (FILL.has(paint) || BOTH.has(paint)) && r[2] - r[0] > THIN && r[3] - r[1] > THIN && fills.length < 5000) fills.push(r);
                if (r && (FILL.has(paint) || BOTH.has(paint)) && (r[2] - r[0] <= THIN || r[3] - r[1] <= THIN)) {
                    // a thin filled rectangle: a rule along its long side
                    if (r[3] - r[1] <= THIN && r[2] - r[0] >= MIN) h.push({ x1: r[0], x2: r[2], y: (r[1] + r[3]) / 2 });
                    else if (r[3] - r[1] >= MIN) v.push({ x: (r[0] + r[2]) / 2, y1: r[1], y2: r[3] });
                    continue;
                }
                const pts = sp.pts;
                if (!r && pts.length > 1) {
                    const straight = pts.length === 2 && (Math.abs(pts[0][0] - pts[1][0]) < 0.5 || Math.abs(pts[0][1] - pts[1][1]) < 0.5);
                    if (!straight && marks.length < 5000) {
                        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
                        marks.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
                    }
                }
                if (!(STROKE.has(paint) || BOTH.has(paint)) || sp.curved) continue;
                for (let i = 1; i < pts.length; i++) addSeg(h, v, pts[i - 1], pts[i]);
                if (sp.closed && pts.length > 2) addSeg(h, v, pts[pts.length - 1], pts[0]);
            }
        }
    }
    const seen = images.filter((b, k) => images.findIndex((c) => c.every((x, j) => Math.abs(x - b[j]) < 0.5)) === k);
    return { images: seen, h: joinH(h), v: joinV(v), marks, fills };
}
