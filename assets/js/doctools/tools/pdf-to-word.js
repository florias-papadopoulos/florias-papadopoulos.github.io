// DocTools tool: PDF to Word (.docx), approximate. pdf.js reads the text with its fonts and where the pictures are
// drawn (pdfword.js); the pictures are cut out of the page as pdf.js draws it; docx (MIT) writes the Word file:
// paragraphs, headings by font size, bold and italic, pictures in place. Columns and tables come out as plain
// paragraphs, and a scanned PDF gives only its page pictures (stated on the page).
import { groupLines } from "../core/text.js";
import { renderPage } from "../core/preview.js";
import { pageItems } from "./pdftext.js";
import { paragraphs, headingLevels, imageBoxes } from "./pdfword.js";
import { toBlob } from "./common.js";

const MARGIN = 1134; // 2 cm in twips

async function cutPictures(page, boxes, hasText) {
    const vp1 = page.getViewport({ scale: 1 });
    const area = vp1.width * vp1.height;
    const keep = boxes.filter((b) => {
        const w = b[2] - b[0], h = b[3] - b[1];
        if (w < 16 || h < 16) return false; // bullets, rules and other small marks
        return !(hasText && w * h > area * 0.85); // a background behind the text
    });
    if (!keep.length) return [];
    const scale = Math.min(2, 4000 / Math.max(vp1.width, vp1.height));
    const vp = page.getViewport({ scale });
    const canvas = await renderPage(page, scale);
    const out = [];
    for (const b of keep) {
        const p1 = vp.convertToViewportPoint(b[0], b[1]), p2 = vp.convertToViewportPoint(b[2], b[3]);
        const r = [p1[0], p1[1], p2[0], p2[1]];
        const x = Math.max(0, Math.floor(Math.min(r[0], r[2]))), y = Math.max(0, Math.floor(Math.min(r[1], r[3])));
        const w = Math.min(canvas.width, Math.ceil(Math.max(r[0], r[2]))) - x, h = Math.min(canvas.height, Math.ceil(Math.max(r[1], r[3]))) - y;
        if (w < 4 || h < 4) continue;
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        c.getContext("2d").drawImage(canvas, x, y, w, h, 0, 0, w, h);
        const jpeg = w * h > 250000;
        const blob = await toBlob(c, jpeg ? "image/jpeg" : "image/png", 0.88);
        out.push({ top: Math.max(b[1], b[3]), wPt: w / scale, hPt: h / scale, type: jpeg ? "jpg" : "png", data: new Uint8Array(await blob.arrayBuffer()) });
        c.width = c.height = 1;
    }
    canvas.width = canvas.height = 1;
    return out;
}

export default {
    accept: ["pdf"], types: ".pdf,application/pdf", multi: false, pages: true,
    drop: "Choose a PDF file", wrong: "PDF to Word takes a PDF file.", runLabel: "Make the Word file",
    setup(ctx) {
        const { el } = ctx.ui;
        const s = ctx.state;
        const check = (label, on) => {
            const lab = el("label", "dt-check");
            const c = el("input");
            c.type = "checkbox";
            c.checked = on;
            c.addEventListener("change", () => ctx.stale());
            lab.appendChild(c);
            lab.appendChild(el("span", null, label));
            ctx.opts.appendChild(lab);
            return c;
        };
        s.pics = check("Keep the pictures", true);
        s.breaks = check("Start each PDF page on a new Word page", true);
    },
    async run(ctx) {
        const s = ctx.state, inp = ctx.inputs[0];
        const lib = await ctx.engines.pdfjs();
        // opened on its own, with the fonts' names (for bold and italic), and closed at the end
        const doc = await ctx.engines.openPdf(inp.bytes, { fontExtraProperties: true });
        try { return await convert(ctx, s, inp, lib, doc); } finally { doc.loadingTask.destroy(); }
    },
};

async function convert(ctx, s, inp, lib, doc) {
    const n = doc.numPages;
    const pages = [];
    let pageSize = null, pictures = 0;
    for (let i = 1; i <= n; i++) {
        ctx.progress("Reading page " + i + " of " + n + "...", i - 1, n);
        const page = await doc.getPage(i);
        if (!pageSize) { const v = page.getViewport({ scale: 1 }); pageSize = [v.width, v.height]; }
        const ops = await page.getOperatorList();
        const items = await pageItems(page, true);
        const paras = paragraphs(groupLines(items));
        let pics = [];
        if (s.pics.checked) pics = await cutPictures(page, imageBoxes(ops.fnArray, ops.argsArray, lib.OPS), items.some((it) => it.str.trim()));
        pictures += pics.length;
        // each picture goes before the first paragraph that starts below its top edge
        const blocks = paras.map((p) => ({ top: p.top, para: p }));
        for (const pic of pics) {
            const k = blocks.findIndex((b) => b.top < pic.top - 1);
            blocks.splice(k < 0 ? blocks.length : k, 0, { top: pic.top, pic });
        }
        pages.push(blocks);
        page.cleanup();
    }
    ctx.progress("Writing the Word file...", 0, 0);
    const D = await ctx.engines.docx();
    const levels = headingLevels(pages.flat().filter((b) => b.para).map((b) => b.para));
    const [pw, ph] = pageSize || [595.28, 841.89];
    const contentPx = ((pw * 20 - 2 * MARGIN) / 20) * (96 / 72);
    const children = [];
    let paraCount = 0;
    pages.forEach((blocks, pi) => {
        blocks.forEach((b, bi) => {
            const breakBefore = s.breaks.checked && pi > 0 && bi === 0;
            if (b.pic) {
                let w = b.pic.wPt * (96 / 72), h = b.pic.hPt * (96 / 72);
                if (w > contentPx) { h *= contentPx / w; w = contentPx; }
                children.push(new D.Paragraph({ pageBreakBefore: breakBefore, children: [new D.ImageRun({ type: b.pic.type, data: b.pic.data, transformation: { width: Math.round(w), height: Math.round(h) } })] }));
                return;
            }
            const p = b.para;
            const level = levels.get(Math.round(p.size * 2) / 2);
            const runs = p.runs.map((r) => new D.TextRun({ text: r.text, bold: r.b || undefined, italics: r.i || undefined, size: Math.max(2, Math.round(r.size * 2)), font: r.family, superScript: r.sup || undefined, color: level ? "000000" : undefined }));
            children.push(new D.Paragraph({ heading: level ? D.HeadingLevel["HEADING_" + level] : undefined, pageBreakBefore: breakBefore, spacing: { after: 120 }, children: runs }));
            paraCount++;
        });
    });
    if (!children.length) children.push(new D.Paragraph({ children: [new D.TextRun("This PDF had no text or pictures DocTools could read.")] }));
    const docx = new D.Document({
        creator: "DocTools",
        styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
        sections: [{ properties: { page: { size: { width: Math.round(pw * 20), height: Math.round(ph * 20) }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } }, children }],
    });
    const blob = await D.Packer.toBlob(docx);
    let note = paraCount + " paragraphs" + (pictures ? ", " + pictures + " pictures" : "") + " from " + n + " page" + (n === 1 ? "" : "s") + ".";
    if (!paraCount && pictures) note += " No text found: a scan? Then the Word file holds the page pictures only.";
    return [{ name: ctx.ui.base(inp.name) + ".docx", blob, kind: "docx", type: "docx", note }];
}
