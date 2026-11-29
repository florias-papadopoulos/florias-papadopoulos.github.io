// DocTools tests for the PDF worker's jobs (work/edit.js, make.js, flow.js) with the served pdf-lib and fontkit.
// Run from the repository root with Node 20 or newer:
//   node assets/js/doctools/test/work.mjs [fixtures-folder] [out-folder]
// The fixtures folder needs nothing: by default the PDFs of this site are used; pictures are made here.
// With an out folder, the results are written there (to look at them, e.g. with pdftoppm).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

globalThis.self = globalThis; // fontkit's UMD file sets self.fontkit when it is not loaded as CommonJS
const root = process.cwd();
const eng = (p) => pathToFileURL(path.join(root, "static/engines", p)).href;
const L0 = await import(eng("pdf-lib-1.17.1/pdf-lib.esm.min.js"));
const fkMod = await import(eng("pdf-lib-fontkit-1.1.1/fontkit.umd.min.js"));
const fontkit = fkMod.default || self.fontkit;
const L = Object.assign({}, L0, { fontkit });
const { merge, split, organize, pageCount } = await import("../work/edit.js");
const { imagesToPdf, textToPdf } = await import("../work/make.js");
const { flowToPdf } = await import("../work/flow.js");
const font = (s) => fs.readFileSync(path.join(root, "static/engines/pdfjs-6.5.438/standard_fonts/LiberationSans-" + s + ".ttf"));

const outDir = process.argv[3];
if (outDir) fs.mkdirSync(outDir, { recursive: true });
const save = (name, b) => outDir && fs.writeFileSync(path.join(outDir, name), b);

let fails = 0, checks = 0;
const ok = (c, what) => { checks++; if (!c) { fails++; console.log("FAIL " + what); } };
const kb = (n) => Math.round(n / 1024) + " KB";
const P = (f) => fs.readFileSync(path.join(root, "_pages/projects", f));
const theory = P("Master-Semester1/cryptography/euclid_attack_theory.pdf");
const slides = P("Master-Semester2/elliptic_curve_cryptography/ecc_signal_presentation.pdf");
const thesis = P("Master-Semester3/master_thesis/msc-thesis.pdf");

// the page objects inside a file: more than its page count would mean hidden pages came along
async function pageObjects(bytes) {
    const d = await L.PDFDocument.load(bytes);
    let n = 0;
    for (const [, o] of d.context.enumerateIndirectObjects()) {
        if (o instanceof L.PDFDict && o.get(L.PDFName.of("Type")) === L.PDFName.of("Page")) n++;
    }
    return { pages: d.getPageCount(), objects: n, doc: d };
}

// merge
let t = performance.now();
const merged = await merge(L, [{ name: "a", bytes: theory }, { name: "b", bytes: slides }]);
let r = await pageObjects(merged);
console.log(`merge 12 + 17 pages: ${r.pages} pages, ${kb(merged.length)} (inputs ${kb(theory.length + slides.length)}), ${Math.round(performance.now() - t)} ms`);
ok(r.pages === 29 && r.objects === 29, "merge page count / hidden pages " + JSON.stringify([r.pages, r.objects]));
ok(merged.length < (theory.length + slides.length) * 1.1, "merge not bigger than its inputs");
save("merged.pdf", merged);
const mergedThesis = await merge(L, [{ name: "t", bytes: thesis }, { name: "u", bytes: theory }]);
r = await pageObjects(mergedThesis);
console.log(`merge thesis + theory: ${r.pages} pages, ${kb(mergedThesis.length)} (thesis ${kb(thesis.length)})`);
ok(r.pages === 122 && r.objects === 122, "merge with links: no second copy of pages " + JSON.stringify([r.pages, r.objects]));
// links among the thesis's pages still point inside the new file
let links = 0, outside = 0;
const pageRefs = new Set(r.doc.getPages().map((p) => p.ref.toString()));
for (const p of r.doc.getPages()) {
    const annots = p.node.lookup(L.PDFName.of("Annots"));
    if (!(annots instanceof L.PDFArray)) continue;
    for (let i = 0; i < annots.size(); i++) {
        const a = annots.lookup(i);
        const d = a.lookup(L.PDFName.of("Dest"));
        const act = a.lookup(L.PDFName.of("A"));
        const arr = d instanceof L.PDFArray ? d : act instanceof L.PDFDict && act.lookup(L.PDFName.of("D")) instanceof L.PDFArray ? act.lookup(L.PDFName.of("D")) : null;
        if (!arr) continue;
        links++;
        if (!pageRefs.has(String(arr.get(0)))) outside++;
    }
}
console.log(`  internal links kept: ${links}, pointing outside the file: ${outside}`);
ok(outside === 0, "every internal link points at a page of the merged file");

// split
const n = await pageCount(L, thesis);
ok(n === 110, "thesis page count " + n);
t = performance.now();
const parts = await split(L, thesis, [[0], [4, 5, 6], [109]]);
console.log(`split thesis into 1, 3 and 1 pages: ${parts.map((b) => kb(b.length)).join(", ")} in ${Math.round(performance.now() - t)} ms`);
for (const [k, want] of [[0, 1], [1, 3], [2, 1]]) {
    r = await pageObjects(parts[k]);
    ok(r.pages === want && r.objects === want, `split part ${k + 1}: ${r.pages} pages, ${r.objects} page objects, want ${want}`);
}
ok(parts[0].length < thesis.length / 4, "a one-page part is much smaller than the thesis");
parts.forEach((b, k) => save(`split-${k + 1}.pdf`, b));

// organize: all pages, reversed, the first turned
let order = Array.from({ length: 12 }, (_, i) => ({ p: 11 - i, r: i === 0 ? 90 : 0 }));
const reordered = await organize(L, theory, order);
r = await pageObjects(reordered);
ok(r.pages === 12, "reorder keeps 12 pages");
ok(r.doc.getPage(0).getRotation().angle === 90 && r.doc.getPage(1).getRotation().angle === 0, "rotation of the first page");
save("reversed.pdf", reordered);
// organize with deleted pages: only two kept
order = [{ p: 2, r: 0 }, { p: 0, r: 270 }];
const two = await organize(L, thesis, order);
r = await pageObjects(two);
console.log(`delete 108 of 110 pages: ${r.pages} pages, ${r.objects} page objects, ${kb(two.length)}`);
ok(r.pages === 2 && r.objects === 2, "deleted pages are gone from the file");
ok(r.doc.getPage(1).getRotation().angle === 270, "turned left");
save("two.pdf", two);

// pictures: a PNG and a JPEG from this site, on A4, letter and their own size
const png = fs.readFileSync(path.join(root, "static/apple-touch-icon.png"));
const pngInfo = { w: png.readUInt32BE(16), h: png.readUInt32BE(20) };
const imgs = [{ bytes: png, type: "png", w: pngInfo.w, h: pngInfo.h, orient: 1 }, { bytes: png, type: "png", w: pngInfo.w, h: pngInfo.h, orient: 6 }];
for (const size of ["a4", "letter", "fit"]) {
    const pdf = await imagesToPdf(L, imgs, { size, orient: "auto", margin: 28.35 });
    r = await pageObjects(pdf);
    const [w, h] = [r.doc.getPage(0).getWidth(), r.doc.getPage(0).getHeight()];
    ok(r.pages === 2, "two pictures, two pages");
    if (size === "a4") ok(Math.round(w) === 595 && Math.round(h) === 842, "A4 page " + [w, h]);
    if (size === "letter") ok(w === 612 && h === 792, "letter page " + [w, h]);
    if (size === "fit") ok(Math.abs(w - (pngInfo.w * 0.75 + 56.7)) < 0.1, "own size page " + [w, h]);
    save(`pictures-${size}.pdf`, pdf);
}

// text
const text = "Γεια σου κόσμε! Привет. Hello.\n\tTabbed\n" + "A long line that has to wrap around the right margin at least once, maybe twice. ".repeat(4) + "\n" + Array.from({ length: 120 }, (_, i) => "Line " + (i + 1)).join("\n") + "\n\fAfter a form feed.";
let res = await textToPdf(L, text, { size: "a4", fontSize: 11, mono: false }, font("Regular"));
r = await pageObjects(res.bytes);
console.log(`text to PDF: ${r.pages} pages, ${kb(res.bytes.length)}`);
ok(r.pages === 4, "text pages " + r.pages);
save("text.pdf", res.bytes);
res = await textToPdf(L, text, { size: "letter", fontSize: 10, mono: true }, font("Regular"));
ok(!!res.note, "monospace falls back for Greek letters, with a note");
res = await textToPdf(L, "def f(x):\n    return x * 2\n", { size: "letter", fontSize: 10, mono: true }, font("Regular"));
ok(!res.note, "monospace for plain ASCII");
save("text-mono.pdf", res.bytes);

// a laid-out document
const blocks = [
    { t: "h", level: 1, runs: [{ text: "A title" }] },
    { t: "p", runs: [{ text: "Normal, " }, { text: "bold", b: true }, { text: ", " }, { text: "italic", i: true }, { text: ", a " }, { text: "link", href: "https://example.org/" }, { text: " and x" }, { text: "2", sup: true }, { text: ". Καλημέρα. " + "Words to fill the line. ".repeat(12) }] },
    { t: "li", ordered: false, depth: 0, runs: [{ text: "A bullet" }] },
    { t: "li", ordered: false, depth: 1, runs: [{ text: "A nested bullet" }] },
    { t: "li", ordered: true, depth: 0, n: 1, runs: [{ text: "Step one" }] },
    { t: "table", rows: [[{ runs: [{ text: "Head 1" }], head: true }, { runs: [{ text: "Head 2" }], head: true }], [{ runs: [{ text: "a\nb" }] }, { runs: [{ text: "c" }] }]] },
    { t: "img", i: 0 },
    { t: "hr" },
    ...Array.from({ length: 60 }, (_, i) => ({ t: "p", runs: [{ text: "Paragraph " + (i + 1) }] })),
];
const flow = await flowToPdf(L, blocks, [{ bytes: png, type: "png", w: pngInfo.w, h: pngInfo.h }], { size: "a4" }, { r: font("Regular"), b: font("Bold"), i: font("Italic"), bi: font("BoldItalic") });
r = await pageObjects(flow);
console.log(`document to PDF: ${r.pages} pages, ${kb(flow.length)}`);
ok(r.pages >= 2, "the document flows onto a second page");
const annots = r.doc.getPage(0).node.lookup(L.PDFName.of("Annots"));
ok(annots instanceof L.PDFArray && annots.size() === 1, "one link annotation");
save("flow.pdf", flow);

console.log(fails ? `${fails} of ${checks} checks failed` : `all ${checks} checks passed`);
process.exit(fails ? 1 : 0);
