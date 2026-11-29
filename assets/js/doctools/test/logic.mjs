// DocTools tests for the pure logic (type sniffing, page ranges, picture sizes and turns, text layout).
// Run from the repository root with Node 20 or newer: node assets/js/doctools/test/logic.mjs
import { sniff, kindOf, zipNames, looksText } from "../core/sniff.js";
import { parseRanges, everyN, perPage, pagesOf, rangeName } from "../core/ranges.js";
import { imageInfo, shown, orientMatrix } from "../core/images.js";
import { decodeText, wrapText, layoutRuns, groupLines, lineText, linesToText } from "../core/text.js";
import { paragraphs, headingLevels, imageBoxes } from "../tools/pdfword.js";
import { pageShapes } from "../tools/pdfshapes.js";
import { alignedGrid } from "../tools/pdftables.js";
import { findColumns } from "../tools/pdfcolumns.js";

let fails = 0, checks = 0;
const eq = (got, want, what) => {
    checks++;
    const g = JSON.stringify(got), w = JSON.stringify(want);
    if (g !== w) { fails++; console.log(`FAIL ${what}\n  got  ${g}\n  want ${w}`); }
};
const bytes = (...parts) => {
    const out = [];
    for (const p of parts) if (typeof p === "string") for (const c of p) out.push(c.charCodeAt(0)); else out.push(...p);
    return new Uint8Array(out);
};

// sniffing
eq(sniff(bytes("%PDF-1.7\n")), "pdf", "pdf");
eq(sniff(bytes("\r\n\r\n%PDF-1.4")), "pdf", "pdf after junk");
eq(sniff(bytes([0xff, 0xd8, 0xff, 0xe0], "JFIF")), "jpeg", "jpeg");
eq(sniff(bytes("\x89PNG\r\n\x1a\n", [0, 0, 0, 13])), "png", "png");
eq(sniff(bytes("RIFF", [1, 2, 3, 4], "WEBPVP8 ")), "webp", "webp");
eq(sniff(bytes("GIF89a", [1, 0, 1, 0])), "gif", "gif");
eq(sniff(bytes("BM", new Array(12).fill(0), [40, 0, 0, 0], new Array(20).fill(0))), "bmp", "bmp");
eq(sniff(bytes("BMW is a car brand.\n")), "text", "text starting with BM");
eq(sniff(bytes([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])), "ole", "old office");
eq(sniff(bytes("Hello, world.\nΚαλημέρα")), "text", "utf-8 text");
eq(sniff(bytes([0xff, 0xfe, 0x48, 0])), "text", "utf-16 with bom");
eq(sniff(bytes([1, 2, 3, 0, 5])), "unknown", "binary");
eq(sniff(new Uint8Array(0)), "unknown", "empty");
eq(looksText(bytes("a\x01b\x02c")), false, "control characters are not text");
// a tiny ZIP with one entry, local header + central directory + end record
function zip(names) {
    const parts = [], central = [];
    let off = 0;
    const le16 = (n) => [n & 255, n >> 8], le32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, n >>> 24];
    for (const n of names) {
        const local = [...le32(0x04034b50), 20, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...le32(0), ...le32(0), ...le32(0), ...le16(n.length), 0, 0, ...[...n].map((c) => c.charCodeAt(0))];
        central.push(...le32(0x02014b50), 20, 0, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...le32(0), ...le32(0), ...le32(0), ...le16(n.length), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...le32(off), ...[...n].map((c) => c.charCodeAt(0)));
        parts.push(...local);
        off += local.length;
    }
    return new Uint8Array([...parts, ...central, ...le32(0x06054b50), 0, 0, 0, 0, ...le16(names.length), ...le16(names.length), ...le32(central.length), ...le32(off), 0, 0]);
}
eq(zipNames(zip(["[Content_Types].xml", "word/document.xml"])), ["[Content_Types].xml", "word/document.xml"], "zip names");
eq(sniff(zip(["[Content_Types].xml", "word/document.xml"])), "docx", "docx");
eq(sniff(zip(["[Content_Types].xml", "xl/workbook.xml"])), "xlsx", "xlsx");
eq(sniff(zip(["mimetype", "content.xml"])), "odf", "odf");
eq(sniff(zip(["a.txt"])), "zip", "zip");
eq(sniff(zip(["word/document.xml"]).slice(0, 60)), "docx", "docx without its central directory");
eq([kindOf("png"), kindOf("pdf"), kindOf("docx"), kindOf("text"), kindOf("xlsx")], ["image", "pdf", "docx", "text", null], "kinds");

// page ranges
eq(parseRanges("1-3, 7, 9-", 12), { ranges: [[1, 3], [7, 7], [9, 12]] }, "ranges");
eq(parseRanges(" 2 – 4 ;5", 6), { ranges: [[2, 4], [5, 5]] }, "dashes and spaces");
eq(parseRanges("-2", 6), { ranges: [[1, 2]] }, "open start");
eq(parseRanges("13", 12).error, "Page 13 does not exist: this PDF has 12 pages.", "too far");
eq(parseRanges("5-3", 12).error, "In 5-3, write the first page first (3-5).", "backwards");
eq(parseRanges("0", 12).error, "Pages start at 1.", "zero");
eq(parseRanges("a", 12).error, "\"a\" is not a page or a range like 2-5.", "not a number");
eq(parseRanges("1-2-3", 12).error, "\"1-2-3\" is not a page or a range like 2-5.", "two dashes");
eq(!!parseRanges("  ", 12).error, true, "empty");
eq(everyN(7, 3), [[1, 3], [4, 6], [7, 7]], "every 3");
eq(perPage(3), [[1, 1], [2, 2], [3, 3]], "per page");
eq(pagesOf([[2, 4], [1, 1]]), [2, 3, 4, 1], "pages of");
eq([rangeName([7, 7]), rangeName([1, 3])], ["page-7", "pages-1-3"], "names");

// pictures
const png = bytes("\x89PNG\r\n\x1a\n", [0, 0, 0, 13], "IHDR", [0, 0, 2, 128, 0, 0, 1, 224]);
eq(imageInfo(png, "png"), { w: 640, h: 480, orient: 1 }, "png size");
// JPEG: SOI, APP1 Exif (big endian, orientation 6), SOF0 480x640
const exif = bytes("Exif", [0, 0], "MM", [0, 42, 0, 0, 0, 8], [0, 1], [0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0], [0, 0, 0, 0]);
const jpg = bytes([0xff, 0xd8, 0xff, 0xe1, 0, exif.length + 2], exif, [0xff, 0xc0, 0, 17, 8, 1, 224, 2, 128, 3], new Array(9).fill(0), [0xff, 0xda]);
eq(imageInfo(jpg, "jpeg"), { w: 640, h: 480, orient: 6 }, "jpeg size and orientation");
eq(shown({ w: 640, h: 480, orient: 6 }), { w: 480, h: 640 }, "turned size");
eq(imageInfo(bytes("GIF89a", [10, 0, 20, 0]), "gif"), { w: 10, h: 20, orient: 1 }, "gif size");
eq(orientMatrix(1, 10, 20, 100, 50), [100, 0, 0, 50, 10, 20], "upright matrix");
eq(orientMatrix(6, 0, 0, 100, 50), [0, -50, 100, 0, 0, 50], "turned right matrix");
eq(orientMatrix(3, 0, 0, 100, 50), [-100, 0, 0, -50, 100, 50], "upside down matrix");
// every orientation maps the unit square onto the box exactly
for (let o = 1; o <= 8; o++) {
    const [a, b, c, d, e, f] = orientMatrix(o, 5, 7, 30, 20);
    const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => [a * u + c * v + e, b * u + d * v + f].join(",")).sort();
    eq(pts, ["35,27", "35,7", "5,27", "5,7"], "orientation " + o + " fills the box");
}

// text
eq(decodeText(bytes([0xef, 0xbb, 0xbf], "hi")), "hi", "utf-8 bom");
eq(decodeText(new Uint8Array([0xe9, 0x74, 0xe9])), "été", "windows-1252 fallback");
eq(decodeText(new TextEncoder().encode("Καλημέρα")), "Καλημέρα", "utf-8");
const len = (s) => s.length;
eq(wrapText("the quick brown fox", 9, len), ["the quick", "brown fox"], "wrap");
eq(wrapText("short", 9, len), ["short"], "no wrap");
eq(wrapText("abcdefghijkl", 5, len), ["abcde", "fghij", "kl"], "long word cut");
eq(wrapText("    indented text here", 12, len), ["    indented", "text here"], "indent kept");
eq(wrapText("", 9, len), [""], "empty line");
const runs = [{ text: "Hello " }, { text: "bold world", b: true }, { text: " again\nnext" }];
const lines = layoutRuns(runs, 11, (s) => s.length);
eq(lines.map((l) => l.segs.map((s) => s.text).join("|")), ["Hello |bold", "world| again", "next"], "styled runs");
eq(lines.map((l) => l.w), [10, 11, 4], "line widths without the trailing space");
eq(layoutRuns([{ text: "abcdefgh" }], 3, (s) => s.length).map((l) => l.segs[0].text), ["abc", "def", "gh"], "styled long word");
const items = [
    { str: "Title", x: 50, y: 700, w: 60, size: 20 },
    { str: "", x: 110, y: 700, w: 0, size: 20, eol: true },
    { str: "First", x: 50, y: 660, w: 30, size: 10 },
    { str: "line", x: 82, y: 660, w: 20, size: 10 },
    { str: "2", x: 102.5, y: 664, w: 4, size: 6 },
    { str: "Second line", x: 50, y: 648, w: 60, size: 10, eol: true },
    { str: "After a gap", x: 50, y: 610, w: 60, size: 10 },
];
const gl = groupLines(items);
eq(gl.map(lineText), ["Title", "First line2", "Second line", "After a gap"], "lines from pieces");
eq(linesToText(gl), "Title\n\nFirst line2\nSecond line\n\nAfter a gap", "text with paragraph gaps");

// PDF to Word: paragraphs, headings, pictures
const it = (str, x, y, size, more) => Object.assign({ str, x, y, w: str.length * size * 0.5, size }, more);
const page = groupLines([
    it("Introduction", 50, 760, 18, { bold: true, eol: true }),
    it("This is the first line of a para-", 50, 720, 10, { eol: true }),
    it("graph that goes on for a while", 50, 708, 10, { eol: true }),
    it("and ends here.", 50, 696, 10, { eol: true }),
    it("A new paragraph, indented.", 70, 684, 10, { italic: true, eol: true }),
    it("Method", 50, 650, 14, { bold: true, eol: true }),
    it("Body text again.", 50, 630, 10),
]);
const paras = paragraphs(page);
eq(paras.map((p) => p.runs.map((r) => r.text).join("")), ["Introduction", "This is the first line of a paragraph that goes on for a while and ends here.", "A new paragraph, indented.", "Method", "Body text again."], "paragraphs");
eq(paras[2].runs[0].i, true, "italic kept");
eq(Array.from(headingLevels(paras)), [[18, 1], [14, 2]], "heading levels by size");
const OPS = { save: 1, restore: 2, transform: 3, paintFormXObjectBegin: 4, paintFormXObjectEnd: 5, paintImageXObject: 6, paintInlineImageXObject: 7 };
eq(imageBoxes([1, 3, 6, 2, 6], [null, [100, 0, 0, 50, 10, 20], ["img1"], null, ["img2"]], OPS), [[10, 20, 110, 70], [0, 0, 1, 1]], "picture boxes");
eq(imageBoxes([3, 4, 6, 5], [[2, 0, 0, 2, 0, 0], [[10, 0, 0, 10, 5, 5]], ["i"], null], OPS), [[10, 10, 30, 30]], "picture inside a form");

// PDF to Word: lines drawn, gaps lined up, columns
const P = Object.assign({}, OPS, { constructPath: 91, stroke: 20, fill: 22, endPath: 28, closeStroke: 21, eoFill: 23, fillStroke: 24, eoFillStroke: 25 });
const sh = pageShapes([91, 91, 91, 91], [
    [20, [new Float32Array([0, 10, 100, 1, 200, 100])], null],           // a stroked horizontal line
    [22, [new Float32Array([0, 50, 0, 1, 51, 0, 1, 51, 300, 1, 50, 300, 4])], null], // a thin filled rectangle: a vertical rule
    [28, [new Float32Array([0, 0, 0, 1, 500, 0, 1, 500, 500, 4])], null], // a clipping path: not a line
    [20, [new Float32Array([0, 0, 0, 1, 30, 40])], null],                // a slanted line: a mark of a plot
], P);
eq([sh.h.length, sh.v.length, sh.marks.length], [1, 1, 1], "lines, a thin rectangle, no clip, a mark");
eq(sh.v[0], { x: 50.5, y1: 0, y2: 300 }, "the rule along the long side");
const row = (y, cells) => ({ y, size: 10, x: cells[0][0], end: cells[cells.length - 1][0] + cells[cells.length - 1][1].length * 5, items: cells.map(([x, s]) => ({ str: s, x, y, w: s.length * 5, size: 10 })) });
const g = alignedGrid([row(700, [[50, "Name"], [150, "Size"]]), row(686, [[50, "SIFT"], [150, "10000"]]), row(672, [[50, "Deep1B"], [150, "250"]])], { cross: false, gap: 1 });
eq(g && g.cols.length, 2, "two columns from the gaps");
eq(g && g.cells.filter((c) => c.c === 1).map((c) => c.items[0].str), ["Size", "10000", "250"], "the second column");
const prosePiece = (x, y, k) => ({ x, end: x + 230, y, size: 10, items: [{ str: "word ".repeat(9) + k, x, y, w: 230, size: 10 }] });
const twoCols = [];
for (let k = 0; k < 30; k++) { twoCols.push(prosePiece(50, 700 - 12 * k, k)); twoCols.push(prosePiece(310, 700 - 12 * k, k)); }
const gc = findColumns(twoCols);
eq(gc.length === 1 && gc[0].a >= 280 && gc[0].b <= 310, true, "one gap between two columns of prose");
const oneCol = Array.from({ length: 40 }, (_, k) => ({ x: 50, end: 540, y: 700 - 12 * k, size: 10, items: [{ str: "word ".repeat(18), x: 50, y: 700 - 12 * k, w: 490, size: 10 }] }));
eq(findColumns(oneCol).length, 0, "no columns in one column of prose");

console.log(fails ? `${fails} of ${checks} checks failed` : `all ${checks} checks passed`);
process.exit(fails ? 1 : 0);
