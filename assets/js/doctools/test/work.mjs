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

// PDF to Word: columns and tables, on small PDFs made here and (optionally) on papers in the fixtures folder
const E = path.join(root, "static/engines/pdfjs-6.5.438/");
const warn = console.warn, log = console.log;
console.warn = () => {}; // pdf.js in Node warns that it cannot draw (no canvas): only text and lines are needed here
const pdfjs = await import(pathToFileURL(E + "pdf.min.mjs").href);
pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(E + "pdf.worker.min.mjs").href;
const D = await import(eng("docx-9.15.4/index.mjs"));
const { unzipSync, strFromU8 } = await import(eng("fflate-0.8.3/browser.js"));
const { readPage } = await import("../tools/pdf-to-word.js");
const { buildDocx } = await import("../tools/pdfdocx.js");

async function toWord(bytes) {
    const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), standardFontDataUrl: E + "standard_fonts/", cMapUrl: E + "cmaps/", isEvalSupported: false, fontExtraProperties: true, verbosity: 0 }).promise;
    const pages = [];
    let size = null;
    for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        if (!size) size = [page.view[2] - page.view[0], page.view[3] - page.view[1]];
        pages.push((await readPage(pdfjs, page)).filter((b) => b.t !== "img"));
    }
    await doc.loadingTask.destroy();
    const blob = await D.Packer.toBlob(buildDocx(D, pages, { size, breaks: true }));
    const docx = new Uint8Array(await blob.arrayBuffer());
    return { pages, docx, xml: strFromU8(unzipSync(docx)["word/document.xml"]) };
}

// the body of document.xml as a list: "P text" for paragraphs, "T rows" (each row: its cells' texts) for tables
function body(xml) {
    const out = [];
    const re = /<w:tbl>|<\/w:tbl>|<w:tr[ >]|<w:tc>|<\/w:tc>|<w:p[ >]|<\/w:p>|<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:gridSpan w:val="(\d+)"\/>|<w:vMerge( w:val="restart")?\/>/g;
    let tbl = null, row = null, cell = null, para = null, m;
    while ((m = re.exec(xml))) {
        const t = m[0];
        if (t === "<w:tbl>") { tbl = { rows: [] }; out.push(tbl); }
        else if (t === "</w:tbl>") tbl = null;
        else if (t.startsWith("<w:tr")) { row = []; tbl.rows.push(row); }
        else if (t === "<w:tc>") { cell = { text: "", span: 1, vmerge: "" }; row.push(cell); }
        else if (t === "</w:tc>") cell = null;
        else if (t.startsWith("<w:p")) { if (!tbl) { para = { p: "" }; out.push(para); } }
        else if (t === "</w:p>") para = null;
        else if (m[1] !== undefined) { if (cell) cell.text += m[1]; else if (para) para.p += m[1]; }
        else if (m[2]) cell.span = +m[2];
        else if (t.startsWith("<w:vMerge")) cell.vmerge = m[3] ? "restart" : "continue";
    }
    return out.filter((x) => x.rows || x.p.trim());
}
const tablesOf = (b) => b.filter((x) => x.rows);
const textOf = (b) => b.filter((x) => !x.rows).map((x) => x.p).join("\n");

const words = "privacy proximity tracking secure efficient protocol satellite collision avoidance encrypted distance threshold".split(" ");
const prose = (k, n) => Array.from({ length: n }, (_, i) => words[(k * 7 + i * 3) % words.length]).join(" ");
async function fixture(draw) {
    const d = await L.PDFDocument.create();
    const f = await d.embedFont(L.StandardFonts.Helvetica), fb = await d.embedFont(L.StandardFonts.HelveticaBold);
    const page = d.addPage([595.28, 841.89]);
    const text = (s, x, y, size, bold) => page.drawText(s, { x, y, size: size || 10, font: bold ? fb : f });
    const line = (x1, y1, x2, y2) => page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.6 });
    draw({ text, line, page });
    return d.save();
}
// a column of prose: lines of 48 characters at most, from y down, with a new paragraph every `para` lines
function column(text, x, y, n, tag, para) {
    for (let k = 0; k < n; k++) {
        let s = tag + " " + k + " " + prose(k, 6);
        if (para && k % para === para - 1) s = s.slice(0, 20); // a short last line ends the paragraph
        text(s.slice(0, 48), x + (para && k % para === 0 && k ? 10 : 0), y - 12 * k);
    }
}

// 1. two columns, a title and an abstract across both, lines written to the PDF row by row (left, right, left...)
let pdf = await fixture(({ text }) => {
    text("A title across both columns", 170, 790, 18, true);
    for (let k = 0; k < 3; k++) text("Abstract " + k + " " + prose(k, 12) + " " + prose(k + 1, 4), 50, 760 - 12 * k);
    for (let k = 0; k < 40; k++) {
        text(("Left " + k + " " + prose(k, 6)).slice(0, 48), 50, 700 - 12 * k);
        text(("Right " + k + " " + prose(k + 3, 6)).slice(0, 48), 315, 700 - 12 * k);
    }
});
let w = await toWord(pdf);
let b = body(w.xml), tx = textOf(b);
save("cols.docx", w.docx);
const iLeft = tx.indexOf("Left 39"), iRight = tx.indexOf("Right 0");
ok(tx.indexOf("A title") === 0 && tx.indexOf("Abstract 2") < tx.indexOf("Left 0"), "two columns: title and abstract first");
ok(iLeft > 0 && iRight > iLeft, "two columns: the whole left column before the right one");
ok(!tablesOf(b).length, "two columns: no table");
log(`PDF to Word, two columns: ${b.length} paragraphs, left column ends at ${iLeft}, right starts at ${iRight}`);

// 2. a ruled table, 4 rows and 3 columns, the first two cells of row 2 joined (no line between them)
pdf = await fixture(({ text, line }) => {
    text("A paragraph before the table, long enough to be prose and not a cell of the table.", 50, 780);
    const xs = [100, 220, 340, 460], ys = [740, 720, 700, 680, 660];
    ys.forEach((y) => line(xs[0], y, xs[3], y));
    xs.forEach((x, k) => {
        if (k === 1) { line(x, ys[0], x, ys[1]); line(x, ys[2], x, ys[4]); } // missing in row 2
        else line(x, ys[0], x, ys[4]);
    });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
        if (r === 1 && c === 1) continue;
        text(r === 1 && c === 0 ? "Joined cell" : `R${r + 1}C${c + 1}`, xs[c] + 5, ys[r] - 14, 10, r === 0);
    }
    text("A paragraph after the table.", 50, 630);
});
w = await toWord(pdf);
b = body(w.xml);
save("ruled.docx", w.docx);
let tb = tablesOf(b);
ok(tb.length === 1 && tb[0].rows.length === 4, "ruled table: one table of 4 rows " + JSON.stringify(tb.map((x) => x.rows.length)));
ok(tb[0] && tb[0].rows[0].map((c) => c.text).join("|") === "R1C1|R1C2|R1C3", "ruled table: first row " + (tb[0] && tb[0].rows[0].map((c) => c.text).join("|")));
ok(tb[0] && tb[0].rows[1].length === 2 && tb[0].rows[1][0].span === 2 && tb[0].rows[1][0].text === "Joined cell", "ruled table: the joined cell spans two columns");
ok(textOf(b).startsWith("A paragraph before") && textOf(b).indexOf("R1C1") < 0, "ruled table: the cells are not paragraphs too");

// 3. a table without lines, between two paragraphs
pdf = await fixture(({ text }) => {
    text("The results of the measurements are in the table below, in milliseconds per query.", 50, 780);
    const rows = [["Dataset", "Queries", "Time"], ["SIFT", "10000", "12.5"], ["Deep1B", "250", "7.1"], ["MNIST", "1000", "3.3"], ["Amazon", "52", "18.0"]];
    rows.forEach((row, r) => row.forEach((s, c) => text(s, 80 + c * 120, 750 - r * 14, 10, r === 0)));
    text("These numbers show that the protocol is efficient enough for practical use.", 50, 660);
});
w = await toWord(pdf);
b = body(w.xml);
save("plain.docx", w.docx);
tb = tablesOf(b);
ok(tb.length === 1 && tb[0].rows.length === 5 && tb[0].rows.every((r) => r.length === 3), "plain table: 5 rows of 3 cells " + JSON.stringify(tb.map((x) => x.rows.map((r) => r.length))));
ok(tb[0] && tb[0].rows[2].map((c) => c.text).join("|") === "Deep1B|250|7.1", "plain table: a row's cells");
ok(textOf(b).indexOf("The results") === 0 && textOf(b).indexOf("These numbers") > 0, "plain table: the paragraphs around it stay paragraphs");

// 4. two columns with a ruled table inside the left one
pdf = await fixture(({ text, line }) => {
    column(text, 50, 780, 22, "Left", 5);
    const xs = [60, 160, 260], ys = [500, 484, 468, 452];
    ys.forEach((y) => line(xs[0], y, xs[2], y));
    xs.forEach((x) => line(x, ys[0], x, ys[3]));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) text(`T${r + 1}${c + 1}`, xs[c] + 4, ys[r] - 12, 9);
    for (let k = 0; k < 16; k++) text(("Lower " + k + " " + prose(k, 6)).slice(0, 48), 50, 430 - 12 * k);
    column(text, 315, 780, 50, "Right", 6);
});
w = await toWord(pdf);
b = body(w.xml);
tx = textOf(b);
save("col-table.docx", w.docx);
tb = tablesOf(b);
ok(tb.length === 1 && tb[0].rows.length === 3 && tb[0].rows[0].length === 2, "table in a column: one 3 by 2 table " + JSON.stringify(tb.map((x) => x.rows.map((r) => r.length))));
const seq = b.map((x) => (x.rows ? "TABLE" : x.p.split(" ")[0])).filter((s, k, a) => s !== a[k - 1]);
ok(seq.join(" ") === "Left TABLE Lower Right", "table in a column: left text, the table, the rest of the left column, then the right column: " + seq.join(" "));

// 5. one column with numbered equations and a short list: no table, no columns
pdf = await fixture(({ text }) => {
    for (let k = 0; k < 8; k++) text("Plain text line number " + k + " " + prose(k, 10), 50, 780 - 12 * k);
    for (let k = 0; k < 4; k++) { text(`x${k} = y${k} + z${k}`, 220, 670 - 18 * k); text(`(${k + 1})`, 520, 670 - 18 * k); }
    for (let k = 0; k < 8; k++) text("More text after the equations " + k + " " + prose(k, 9), 50, 580 - 12 * k);
});
w = await toWord(pdf);
b = body(w.xml);
ok(!tablesOf(b).length, "numbered equations are not a table");
ok(textOf(b).indexOf("Plain text line number 7") < textOf(b).indexOf("x0 = y0"), "one column keeps its order");

// real papers, if a folder with them is given (they are not in the repository): what was found, page by page
const fixDir = process.argv[2];
if (fixDir && fs.existsSync(fixDir) && fs.statSync(fixDir).isDirectory()) {
    for (const f of fs.readdirSync(fixDir).filter((x) => x.endsWith(".pdf")).sort()) {
        const t0 = performance.now();
        const r = await toWord(fs.readFileSync(path.join(fixDir, f)));
        const bb = body(r.xml);
        const kinds = r.pages.flat().filter((x) => x.t === "table").map((x) => x.table.kind + " " + x.table.R + "x" + x.table.C);
        log(`  ${f}: ${r.pages.length} pages, ${bb.filter((x) => !x.rows).length} paragraphs, tables: ${kinds.join(", ") || "none"} (${Math.round(performance.now() - t0)} ms)`);
        save(f.replace(/\.pdf$/, ".docx"), r.docx);
    }
}
console.warn = warn;

console.log(fails ? `${fails} of ${checks} checks failed` : `all ${checks} checks passed`);
process.exit(fails ? 1 : 0);
