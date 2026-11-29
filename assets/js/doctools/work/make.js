// DocTools worker: new PDFs from pictures and from plain text, with pdf-lib (MIT). L is the pdf-lib module.
//   imagesToPdf(L, images, opt, progress) -> Uint8Array
//       images: [{ bytes, type: "jpeg" | "png", w, h, orient }] (w, h as stored, orient = EXIF orientation)
//       opt: { size: "a4" | "letter" | "fit", orient: "auto" | "portrait" | "landscape", margin: points }
//   textToPdf(L, text, opt, font) -> { bytes, note }
//       opt: { size: "a4" | "letter", fontSize, mono }; font: bytes of a TrueType font for the sans text
//       (fontkit registered by the caller). Monospace is the standard Courier, which only has Western letters; for
//       other letters the text is set in the sans font instead, and note says so.

import { orientMatrix, shown } from "../core/images.js";
import { wrapText } from "../core/text.js";

export const PAGE = { a4: [595.28, 841.89], letter: [612, 792] };

export async function imagesToPdf(L, images, opt, progress) {
    const doc = await L.PDFDocument.create();
    const m = opt.margin || 0;
    for (let i = 0; i < images.length; i++) {
        const im = images[i];
        const img = im.type === "jpeg" ? await doc.embedJpg(im.bytes) : await doc.embedPng(im.bytes);
        const sh = shown({ w: im.w || img.width, h: im.h || img.height, orient: im.orient || 1 });
        let pw, ph;
        if (opt.size === "fit") {
            // the page is the picture at 96 pixels per inch, plus the margins
            pw = sh.w * 0.75 + 2 * m;
            ph = sh.h * 0.75 + 2 * m;
        } else {
            [pw, ph] = PAGE[opt.size] || PAGE.a4;
            const wide = opt.orient === "landscape" || (opt.orient !== "portrait" && sh.w > sh.h);
            if (wide) [pw, ph] = [ph, pw];
        }
        const page = doc.addPage([pw, ph]);
        // as big as fits inside the margins; a small picture is enlarged at most to 48 pixels per inch
        const s = Math.min((pw - 2 * m) / sh.w, (ph - 2 * m) / sh.h, 1.5);
        const W = sh.w * s, H = sh.h * s;
        const x = (pw - W) / 2, y = (ph - H) / 2;
        const name = "Im" + i;
        page.node.setXObject(L.PDFName.of(name), img.ref);
        page.pushOperators(
            L.pushGraphicsState(),
            L.concatTransformationMatrix(...orientMatrix(im.orient || 1, x, y, W, H)),
            L.drawObject(name),
            L.popGraphicsState(),
        );
        progress && progress("images", i + 1, images.length);
    }
    progress && progress("save", 0, 1);
    return doc.save();
}

// characters Courier (WinAnsi) can show
function winAnsiOk(font, text) {
    const uniq = Array.from(new Set(text.replace(/[\n\r\t\f]/g, ""))).join("");
    try { font.encodeText(uniq); return true; } catch (e) { return false; }
}

export async function textToPdf(L, text, opt, fontBytes, progress) {
    const doc = await L.PDFDocument.create();
    if (L.fontkit) doc.registerFontkit(L.fontkit);
    let note = "";
    let font;
    if (opt.mono) {
        font = await doc.embedFont(L.StandardFonts.Courier);
        if (!winAnsiOk(font, text)) {
            font = await doc.embedFont(fontBytes, { subset: true });
            note = "The text has letters the monospace font does not have, so it is set in Liberation Sans.";
        }
    } else font = await doc.embedFont(fontBytes, { subset: true });
    const size = opt.fontSize || 11;
    const lead = size * 1.35;
    const [pw, ph] = PAGE[opt.size] || PAGE.a4;
    const m = 56.69; // 2 cm
    const maxW = pw - 2 * m;
    const cache = new Map();
    const measure = (s) => {
        let w = cache.get(s);
        if (w === undefined) { w = font.widthOfTextAtSize(s, size); if (s.length < 40) cache.set(s, w); }
        return w;
    };
    const tab = opt.mono ? 8 : 4;
    const blocks = text.replace(/\r\n?/g, "\n").split("\f");
    let page = null, y = 0, count = 0;
    const newPage = () => { page = doc.addPage([pw, ph]); y = ph - m - size; };
    const total = text.length || 1;
    let done = 0;
    for (const block of blocks) {
        newPage();
        for (const raw of block.split("\n")) {
            // tabs to the next tab stop, and letters the font cannot show as they are left to the font's own box
            let line = "";
            for (const ch of raw) line += ch === "\t" ? " ".repeat(tab - (line.length % tab)) : ch;
            for (const l of wrapText(line, maxW, measure)) {
                if (y < m) newPage();
                if (l.trim()) page.drawText(l, { x: m, y, size, font });
                y -= lead;
            }
            done += raw.length + 1;
            if (++count % 400 === 0 && progress) progress("text", done, total);
        }
    }
    progress && progress("save", 0, 1);
    return { bytes: await doc.save(), note };
}
