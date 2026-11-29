// DocTools PDF worker: every job that writes a PDF with pdf-lib (merge, split, pages, pictures, text, Word layout).
// Bundled with its imports by Hugo (layouts/partials/doctools/app.html) and started by the page from a blob: URL
// whose only line imports this bundle, so that it keeps the page's Content-Security-Policy (README.md).
//
// Messages in:  { id, op, args, eng: { pdflib, fontkit, fonts } }   (engine URLs, fonts = folder of the TTF files)
// Messages out: { dtnet } (netreport.js), { id, progress: [phase, done, total] },
//               { id, ok: true, out } or { id, ok: false, err, code, file }
// out: a Uint8Array (transferred), an array of them, or { bytes, note } for text.

import "./netreport.js";
import { merge, split, organize, pageCount } from "./edit.js";
import { imagesToPdf, textToPdf } from "./make.js";
import { flowToPdf } from "./flow.js";

let L = null, fontkit = null;
const fonts = new Map();

async function lib(eng, withFonts) {
    if (!L) L = await import(eng.pdflib);
    if (withFonts && !fontkit) {
        await import(eng.fontkit); // a UMD file: it sets self.fontkit
        fontkit = self.fontkit;
    }
    return L;
}

async function font(eng, name) {
    if (!fonts.has(name)) {
        const r = await fetch(eng.fonts + "LiberationSans-" + name + ".ttf");
        if (!r.ok) throw new Error("font " + name + ": " + r.status);
        fonts.set(name, new Uint8Array(await r.arrayBuffer()));
    }
    return fonts.get(name);
}

// pdf-lib with fontkit attached, for the jobs that embed Liberation Sans (make.js and flow.js register it)
const withFontkit = (L) => Object.assign({}, L, { fontkit });

const OPS = {
    count: async (a, eng) => pageCount(await lib(eng), a.bytes),
    merge: async (a, eng, p) => merge(await lib(eng), a.files, p),
    split: async (a, eng, p) => split(await lib(eng), a.bytes, a.groups, p),
    organize: async (a, eng) => organize(await lib(eng), a.bytes, a.order),
    images: async (a, eng, p) => imagesToPdf(await lib(eng), a.images, a.opt, p),
    text: async (a, eng, p) => textToPdf(withFontkit(await lib(eng, true)), a.text, a.opt, await font(eng, "Regular"), p),
    flow: async (a, eng, p) => {
        const K = withFontkit(await lib(eng, true));
        const f = { r: await font(eng, "Regular"), b: await font(eng, "Bold"), i: await font(eng, "Italic"), bi: await font(eng, "BoldItalic") };
        return flowToPdf(K, a.blocks, a.images, a.opt, f, p);
    },
};

function buffers(out) {
    if (out instanceof Uint8Array) return [out.buffer];
    if (Array.isArray(out)) return out.filter((x) => x instanceof Uint8Array).map((x) => x.buffer);
    if (out && out.bytes instanceof Uint8Array) return [out.bytes.buffer];
    return [];
}

self.onmessage = async (e) => {
    const m = e.data;
    if (!m || !m.op) return;
    let last = 0;
    const progress = (phase, done, total) => {
        const now = performance.now();
        if (now - last > 100 || done === total) { last = now; self.postMessage({ id: m.id, progress: [phase, done, total] }); }
    };
    try {
        const op = OPS[m.op];
        if (!op) throw new Error("unknown job " + m.op);
        const out = await op(m.args, m.eng, progress);
        self.postMessage({ id: m.id, ok: true, out }, buffers(out));
    } catch (err) {
        self.postMessage({ id: m.id, ok: false, err: String((err && err.message) || err), code: err && err.code, file: err && err.file });
    }
};
