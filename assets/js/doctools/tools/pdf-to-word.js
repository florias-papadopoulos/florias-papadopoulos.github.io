// DocTools tool: PDF to Word (.docx), approximate. pdf.js reads the text with its fonts and what the page draws
// (pdftext.js, pdfshapes.js); pdfcolumns.js and pdftables.js work out the reading order, the columns and the
// tables; pdfword.js joins lines into paragraphs and headings; the pictures are cut out of the page as pdf.js draws
// it; pdfdocx.js writes the Word file with docx (MIT). The limits are stated on the page (content/doctools).
//   readPage(lib, page) -> [{ t: "para", para } | { t: "table", table } | { t: "img", box }] (no browser needed:
//       the Node tests use it too)
import { renderPage } from "../core/preview.js";
import { pageItems } from "./pdftext.js";
import { paragraphs } from "./pdfword.js";
import { pageShapes } from "./pdfshapes.js";
import { layoutPage } from "./pdfcolumns.js";
import { buildDocx, tableCount } from "./pdfdocx.js";
import { toBlob } from "./common.js";

export async function readPage(lib, page) {
    const ops = await page.getOperatorList(); // also loads the fonts, for bold and italic
    const items = await pageItems(page, true);
    const shapes = pageShapes(ops.fnArray, ops.argsArray, lib.OPS);
    const out = [];
    for (const b of layoutPage(items, shapes, page.view)) {
        if (b.t === "lines") for (const para of paragraphs(b.lines)) out.push({ t: "para", para });
        else out.push(b);
    }
    return out;
}

async function cutPictures(page, keep) {
    const vp1 = page.getViewport({ scale: 1 });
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
        if (w < 4 || h < 4) { out.push(null); continue; }
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        c.getContext("2d").drawImage(canvas, x, y, w, h, 0, 0, w, h);
        const jpeg = w * h > 250000;
        const blob = await toBlob(c, jpeg ? "image/jpeg" : "image/png", 0.88);
        out.push({ wPt: w / scale, hPt: h / scale, type: jpeg ? "jpg" : "png", data: new Uint8Array(await blob.arrayBuffer()) });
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
    let pageSize = null, pictures = 0, paras = 0;
    for (let i = 1; i <= n; i++) {
        ctx.progress("Reading page " + i + " of " + n + "...", i - 1, n);
        const page = await doc.getPage(i);
        if (!pageSize) { const v = page.getViewport({ scale: 1 }); pageSize = [v.width, v.height]; }
        let blocks = await readPage(lib, page);
        const boxes = blocks.filter((b) => b.t === "img");
        if (s.pics.checked && boxes.length) {
            const pics = await cutPictures(page, boxes.map((b) => b.box));
            boxes.forEach((b, k) => { if (pics[k]) { b.t = "pic"; b.pic = pics[k]; } });
        }
        blocks = blocks.filter((b) => b.t !== "img");
        pictures += blocks.filter((b) => b.t === "pic").length;
        paras += blocks.filter((b) => b.t === "para").length;
        pages.push(blocks);
        page.cleanup();
    }
    ctx.progress("Writing the Word file...", 0, 0);
    const D = await ctx.engines.docx();
    const blob = await D.Packer.toBlob(buildDocx(D, pages, { size: pageSize, breaks: s.breaks.checked }));
    const tables = tableCount(pages);
    let note = paras + " paragraphs" + (tables ? ", " + tables + " table" + (tables === 1 ? "" : "s") : "") + (pictures ? ", " + pictures + " pictures" : "") + " from " + n + " page" + (n === 1 ? "" : "s") + ".";
    if (!paras && !tables && pictures) note += " No text found: a scan? Then the Word file holds the page pictures only.";
    return [{ name: ctx.ui.base(inp.name) + ".docx", blob, kind: "docx", type: "docx", note }];
}
