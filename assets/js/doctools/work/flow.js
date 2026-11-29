// DocTools worker: lays out a simple document (from Word to PDF) on PDF pages with pdf-lib (MIT).
//   flowToPdf(L, blocks, images, opt, fonts, progress) -> Uint8Array
//   blocks: [{ t: "p", runs } | { t: "h", level: 1..6, runs } | { t: "li", ordered, depth, n, runs }
//            | { t: "img", i } | { t: "table", rows: [[{ runs, head }]] } | { t: "hr" } | { t: "gap" }]
//   runs: [{ text, b, i, u, s, sup, sub, mono, href, grey }]   ("\n" in a text is a line break)
//   images: [{ bytes, type: "png" | "jpeg", w, h }] (pixels); opt: { size: "a4" | "letter" }
//   fonts: { r, b, i, bi }: bytes of the four Liberation Sans styles (fontkit registered by the caller)
// The look is deliberately plain: Liberation Sans 11 pt, margins of 2.5 cm, headings bigger and bold.

import { layoutRuns } from "../core/text.js";
import { PAGE } from "./make.js";

const HEAD = { 1: [20, 16, 8], 2: [16, 14, 6], 3: [13.5, 12, 5], 4: [12, 10, 4], 5: [11, 10, 4], 6: [11, 10, 4] }; // size, before, after
const BASE = 11, LEAD = 1.3, MARGIN = 70.87; // 2.5 cm
const LINK = [0.1, 0.3, 0.75], GREY = [0.45, 0.45, 0.45];

export async function flowToPdf(L, blocks, images, opt, fontBytes, progress) {
    const doc = await L.PDFDocument.create();
    if (L.fontkit) doc.registerFontkit(L.fontkit);
    const F = {};
    for (const k of ["r", "b", "i", "bi"]) F[k] = await doc.embedFont(fontBytes[k], { subset: true });
    const courier = await doc.embedFont(L.StandardFonts.Courier);
    const monoOk = new Map();
    const fontOf = (run) => {
        if (run.mono) {
            let ok = monoOk.get(run.text);
            if (ok === undefined) { try { courier.encodeText(run.text.replace(/\n/g, "")); ok = true; } catch (e) { ok = false; } monoOk.set(run.text, ok); }
            if (ok) return courier;
        }
        return F[(run.b ? "b" : "") + (run.i ? "i" : "") || "r"];
    };
    const sizeOf = (run, base) => (run.sup || run.sub ? base * 0.65 : base);

    const [pw, ph] = PAGE[opt.size] || PAGE.a4;
    const x0 = MARGIN, maxW = pw - 2 * MARGIN, bottom = MARGIN;
    let page = null, y = 0, atTop = true;
    const newPage = () => { page = doc.addPage([pw, ph]); y = ph - MARGIN; atTop = true; };
    const room = (h) => { if (y - h < bottom && !atTop) newPage(); };
    newPage();

    const link = (x, yb, w, h, href) => {
        const annot = doc.context.obj({
            Type: "Annot", Subtype: "Link", Rect: [x, yb, x + w, yb + h], Border: [0, 0, 0],
            A: { Type: "Action", S: "URI", URI: L.PDFString.of(href) },
        });
        page.node.addAnnot(doc.context.register(annot));
    };

    // styled runs as lines at x, width w, base size; returns nothing, moves y
    const text = (runs, x, w, base, style) => {
        const rs = runs.map((r) => Object.assign({}, style, r));
        const measure = (s, r) => fontOf(r).widthOfTextAtSize(s, sizeOf(r, base));
        const lines = layoutRuns(rs, w, measure);
        for (const line of lines) {
            const lh = base * LEAD;
            room(lh);
            atTop = false;
            const yb = y - base * 1.02;
            let cx = x;
            for (const s of line.segs) {
                const r = s.run, size = sizeOf(r, base), font = fontOf(r);
                const rise = r.sup ? base * 0.35 : r.sub ? -base * 0.15 : 0;
                const color = r.href ? LINK : r.grey ? GREY : null;
                const c = color ? L.rgb(...color) : L.rgb(0, 0, 0);
                if (s.text.trim()) page.drawText(s.text, { x: cx, y: yb + rise, size, font, color: c });
                if (r.u || r.href) page.drawLine({ start: { x: cx, y: yb - size * 0.12 }, end: { x: cx + s.w, y: yb - size * 0.12 }, thickness: size * 0.05, color: c });
                if (r.s) page.drawLine({ start: { x: cx, y: yb + size * 0.3 }, end: { x: cx + s.w, y: yb + size * 0.3 }, thickness: size * 0.05, color: c });
                if (r.href && /^(https?:|mailto:)/i.test(r.href)) link(cx, yb - size * 0.2, s.w, size * 1.1, r.href);
                cx += s.w;
            }
            y -= lh;
        }
        return lines.length;
    };

    const embedded = new Map();
    const image = async (k, x, w) => {
        const im = images[k];
        if (!im) return;
        let img = embedded.get(k);
        if (!img) { img = im.type === "jpeg" ? await doc.embedJpg(im.bytes) : await doc.embedPng(im.bytes); embedded.set(k, img); }
        let iw = (im.w || img.width) * 0.75, ih = (im.h || img.height) * 0.75;
        const s = Math.min(1, w / iw, (ph - 2 * MARGIN) / ih);
        iw *= s; ih *= s;
        room(ih);
        page.drawImage(img, { x, y: y - ih, width: iw, height: ih });
        y -= ih + 4;
        atTop = false;
    };

    const table = (rows) => {
        const cols = Math.max(1, ...rows.map((r) => r.length));
        const cw = maxW / cols, pad = 4, size = 10, lh = size * LEAD;
        for (const row of rows) {
            const cells = [];
            for (let c = 0; c < cols; c++) {
                const cell = row[c] || { runs: [] };
                const rs = cell.runs.map((r) => (cell.head ? Object.assign({}, r, { b: true }) : r));
                const measure = (s, r) => fontOf(r).widthOfTextAtSize(s, sizeOf(r, size));
                cells.push(layoutRuns(rs, cw - 2 * pad, measure));
            }
            const rh = Math.max(1, ...cells.map((l) => l.length)) * lh + 2 * pad;
            room(rh);
            atTop = false;
            cells.forEach((lines, c) => {
                const cx = x0 + c * cw;
                page.drawRectangle({ x: cx, y: y - rh, width: cw, height: rh, borderColor: L.rgb(0.6, 0.6, 0.6), borderWidth: 0.6 });
                let ly = y - pad;
                for (const line of lines) {
                    let lx = cx + pad;
                    for (const s of line.segs) {
                        if (s.text.trim()) page.drawText(s.text, { x: lx, y: ly - size * 1.02, size: sizeOf(s.run, size), font: fontOf(s.run), color: s.run.href ? L.rgb(...LINK) : L.rgb(0, 0, 0) });
                        lx += s.w;
                    }
                    ly -= lh;
                }
            });
            y -= rh;
        }
        y -= 6;
    };

    for (let k = 0; k < blocks.length; k++) {
        const b = blocks[k];
        if (b.t === "h") {
            const [size, before, after] = HEAD[b.level] || HEAD[6];
            if (!atTop) y -= before;
            room(size * LEAD * 2); // a heading does not stay alone at the bottom of a page
            text(b.runs, x0, maxW, size, { b: true, i: b.level === 6 });
            y -= after;
        } else if (b.t === "p") {
            if (!b.runs.some((r) => String(r.text).trim())) { y -= BASE * LEAD * 0.6; continue; }
            text(b.runs, x0, maxW, BASE, {});
            y -= 6;
        } else if (b.t === "li") {
            const indent = 18 * (b.depth + 1);
            const marker = b.ordered ? b.n + "." : b.depth % 2 ? "◦" : "•";
            room(BASE * LEAD);
            const mw = F.r.widthOfTextAtSize(marker, BASE);
            page.drawText(marker, { x: x0 + indent - 5 - mw, y: y - BASE * 1.02, size: BASE, font: F.r });
            text(b.runs.length ? b.runs : [{ text: " " }], x0 + indent, maxW - indent, BASE, {});
            y -= 2;
            const next = blocks[k + 1];
            if (!next || next.t !== "li") y -= 4;
        } else if (b.t === "img") {
            await image(b.i, x0, maxW);
        } else if (b.t === "table") {
            table(b.rows);
        } else if (b.t === "hr") {
            room(12);
            page.drawLine({ start: { x: x0, y: y - 6 }, end: { x: x0 + maxW, y: y - 6 }, thickness: 0.6, color: L.rgb(0.6, 0.6, 0.6) });
            y -= 12;
        } else if (b.t === "gap") {
            y -= BASE * LEAD;
        }
        if (progress && k % 20 === 0) progress("layout", k + 1, blocks.length);
    }
    progress && progress("save", 0, 1);
    return doc.save();
}
