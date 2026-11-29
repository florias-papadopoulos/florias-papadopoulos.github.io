// DocTools tool: Word to PDF, approximate. mammoth (BSD 2) reads the .docx into simple HTML (headings, paragraphs,
// lists, tables, pictures, bold, italic, links), the HTML is parsed with DOMParser (nothing in it runs or loads) and
// turned into blocks, and the PDF worker lays them out (work/flow.js). Word's own layout (fonts, spacing, columns,
// headers and footers, text boxes) is not kept: stated on the page.
import { imageInfo } from "../core/images.js";
import { pdfResult, toBlob, steps } from "./common.js";

const IMG = "dt-img:";

// the inline content of an element as styled runs; pictures become { img: k } markers
function inline(node, style, out) {
    for (const ch of node.childNodes) {
        if (ch.nodeType === 3) { out.push(Object.assign({ text: ch.nodeValue.replace(/\s+/g, " ") }, style)); continue; }
        if (ch.nodeType !== 1) continue;
        const tag = ch.tagName.toLowerCase();
        if (tag === "br") { out.push(Object.assign({ text: "\n" }, style)); continue; }
        if (tag === "img") { const src = ch.getAttribute("src") || ""; if (src.indexOf(IMG) === 0) out.push({ img: +src.slice(IMG.length) }); continue; }
        if (tag === "ul" || tag === "ol" || tag === "table") continue; // handled as blocks
        const s = Object.assign({}, style);
        if (tag === "strong" || tag === "b") s.b = true;
        if (tag === "em" || tag === "i") s.i = true;
        if (tag === "u") s.u = true;
        if (tag === "s" || tag === "del") s.s = true;
        if (tag === "sup") s.sup = true;
        if (tag === "sub") s.sub = true;
        if (tag === "code") s.mono = true;
        if (tag === "a" && ch.getAttribute("href") && !/^#/.test(ch.getAttribute("href"))) s.href = ch.getAttribute("href");
        inline(ch, s, out);
    }
    return out;
}

// a list of runs and picture markers -> blocks of text and pictures
function split(parts, make, blocks) {
    let runs = [];
    const flush = () => { if (runs.length) { blocks.push(make(runs)); runs = []; } };
    for (const p of parts) {
        if (p.img !== undefined) { flush(); blocks.push({ t: "img", i: p.img }); } else runs.push(p);
    }
    if (runs.length || !blocks.length) blocks.push(make(runs));
}

function trimRuns(runs) {
    while (runs.length && !runs[0].text.trim() && runs[0].text !== "\n") runs.shift();
    if (runs.length) runs[0] = Object.assign({}, runs[0], { text: runs[0].text.replace(/^ +/, "") });
    return runs;
}

function list(el, ordered, depth, blocks) {
    let n = 0;
    for (const li of el.children) {
        if (li.tagName.toLowerCase() !== "li") continue;
        n++;
        const parts = inline(li, {}, []);
        split(parts, (runs) => ({ t: "li", ordered, depth, n, runs: trimRuns(runs) }), blocks);
        for (const sub of li.children) {
            const tag = sub.tagName.toLowerCase();
            if (tag === "ul" || tag === "ol") list(sub, tag === "ol", depth + 1, blocks);
        }
    }
}

export function toBlocks(body) {
    const blocks = [];
    const walk = (parent) => {
        for (const el of parent.children) {
            const tag = el.tagName.toLowerCase();
            if (/^h[1-6]$/.test(tag)) split(inline(el, {}, []), (runs) => ({ t: "h", level: +tag[1], runs: trimRuns(runs) }), blocks);
            else if (tag === "p") split(inline(el, {}, []), (runs) => ({ t: "p", runs: trimRuns(runs) }), blocks);
            else if (tag === "ul" || tag === "ol") list(el, tag === "ol", 0, blocks);
            else if (tag === "table") {
                const rows = [];
                for (const tr of el.querySelectorAll("tr")) {
                    const cells = [];
                    for (const td of tr.children) {
                        const runs = [];
                        Array.from(td.children).forEach((c, k) => {
                            if (k) runs.push({ text: "\n" });
                            runs.push(...inline(c, {}, []).filter((r) => r.img === undefined));
                        });
                        if (!td.children.length) runs.push(...inline(td, {}, []).filter((r) => r.img === undefined));
                        cells.push({ runs: trimRuns(runs), head: td.tagName.toLowerCase() === "th" });
                    }
                    rows.push(cells);
                }
                if (rows.length) blocks.push({ t: "table", rows });
            } else if (tag === "hr") blocks.push({ t: "hr" });
            else walk(el); // div, blockquote and the like: their content
        }
    };
    walk(body);
    return blocks;
}

export default {
    accept: ["docx"], types: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document", multi: false,
    drop: "Choose a Word file (.docx)", wrong: "Word to PDF takes a Word document saved as .docx (old .doc files: save them as .docx first).", runLabel: "Make the PDF",
    setup(ctx) {
        const s = ctx.state;
        s.size = ctx.ui.choice("Page size", "dt-wsize", [{ value: "a4", label: "A4" }, { value: "letter", label: "US Letter" }], "a4", () => ctx.stale());
        ctx.opts.appendChild(s.size);
    },
    async run(ctx) {
        const s = ctx.state, inp = ctx.inputs[0];
        ctx.progress("Loading the Word reader (about 0.4 MB, only the first time)...", 0, 0);
        const mammoth = await ctx.engines.mammoth();
        ctx.progress("Reading the Word file...", 0, 0);
        const raw = [];
        const res = await mammoth.convertToHtml({ arrayBuffer: inp.bytes.slice(0) }, {
            convertImage: mammoth.images.imgElement(async (image) => {
                raw.push({ type: image.contentType, bytes: new Uint8Array(await image.readAsArrayBuffer()) });
                return { src: IMG + (raw.length - 1) };
            }),
        });
        const html = new DOMParser().parseFromString("<!doctype html><body>" + res.value, "text/html");
        const blocks = toBlocks(html.body);
        // pictures: PNG and JPEG as they are; GIF, BMP, WebP redrawn as PNG; others (EMF, WMF, TIFF) left out
        const images = [];
        let missing = 0;
        for (let k = 0; k < raw.length; k++) {
            const im = raw[k];
            const t = /png/.test(im.type) ? "png" : /jpe?g/.test(im.type) ? "jpeg" : null;
            if (t) {
                const info = imageInfo(im.bytes, t) || {};
                images.push({ bytes: im.bytes, type: t, w: info.w, h: info.h });
                continue;
            }
            try {
                const bmp = await createImageBitmap(new Blob([im.bytes], { type: im.type }));
                const c = document.createElement("canvas");
                c.width = bmp.width; c.height = bmp.height;
                c.getContext("2d").drawImage(bmp, 0, 0);
                const b = await toBlob(c, "image/png");
                images.push({ bytes: new Uint8Array(await b.arrayBuffer()), type: "png", w: c.width, h: c.height });
            } catch (e) {
                images.push(null);
                missing++;
            }
        }
        for (const b of blocks) if (b.t === "img" && !images[b.i]) { b.t = "p"; b.runs = [{ text: "[a picture in a format this browser cannot draw]", i: true, grey: true }]; }
        const list = images.filter(Boolean);
        const out = await ctx.engines.work("flow", { blocks, images, opt: { size: s.size.value() } }, list.map((i) => i.bytes.buffer), steps(ctx, "Laying out the pages"));
        const r = pdfResult(ctx.ui.base(inp.name) + ".pdf", out, blocks.length + " paragraphs, tables and pictures.");
        if (missing) r.warn = missing + " picture" + (missing === 1 ? " is" : "s are") + " in a format the browser cannot draw (for example EMF drawings): left out.";
        return [r];
    },
};
