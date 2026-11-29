// DocTools, PDF to Word: the Word file, written with docx (MIT). Pure given the docx module D, so the Node tests
// build the same file as the browser (test/work.mjs).
//   buildDocx(D, pages, opt) -> D.Document
//   pages: [[block]] with blocks { t: "para", para } (pdfword.js paragraphs), { t: "table", table } (pdftables.js),
//          { t: "pic", pic: { type: "png" | "jpg", data, wPt, hPt } }
//   opt: { size: [width, height] in points, breaks: start each PDF page on a new Word page }
//   tableCount(pages) -> number of tables, cellText(cell) -> the text of a table cell (for notes and tests)

import { groupLines } from "../core/text.js";
import { paragraphs, headingLevels, lineRuns, mainSize } from "./pdfword.js";

const MARGIN = 1134; // 2 cm in twips

// a cell's text as styled runs: its lines in order, joined by spaces
function cellRuns(cell) {
    const lines = groupLines(cell.items.slice().sort((a, b) => b.y - a.y || a.x - b.x));
    const paras = paragraphs(lines);
    return paras.map((p) => p.runs);
}

export const cellText = (cell) => cellRuns(cell).map((runs) => runs.map((r) => r.text).join("")).join(" ").trim();

export const tableCount = (pages) => pages.reduce((n, bs) => n + bs.filter((b) => b.t === "table").length, 0);

function runOf(D, r, level) {
    return new D.TextRun({ text: r.text, bold: r.b || undefined, italics: r.i || undefined, size: Math.max(2, Math.round(r.size * 2)), font: r.family, superScript: r.sup || undefined, color: level ? "000000" : undefined });
}

function tableOf(D, t, widthTw, first) {
    const none = { style: D.BorderStyle.NONE, size: 0, color: "FFFFFF" };
    const line = { style: D.BorderStyle.SINGLE, size: 4, color: "808080" };
    const borders = t.kind === "grid"
        ? { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line }
        : t.kind === "rules"
            ? { top: line, bottom: line, left: none, right: none, insideHorizontal: none, insideVertical: none }
            : { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
    const total = t.colW.reduce((a, b) => a + b, 0) || 1;
    const colTw = t.colW.map((w) => Math.max(200, Math.round((w / total) * widthTw)));
    const rows = [];
    for (let r = 0; r < t.R; r++) {
        const cells = t.cells.filter((c) => c.r === r).sort((a, b) => a.c - b.c);
        const children = cells.map((c) => {
            const paras = cellRuns(c);
            const kids = paras.length ? paras.map((runs) => new D.Paragraph({ children: runs.map((x) => runOf(D, x)) })) : [new D.Paragraph({ children: [] })];
            const w = colTw.slice(c.c, c.c + c.cs).reduce((a, b) => a + b, 0);
            return new D.TableCell({ children: kids, columnSpan: c.cs > 1 ? c.cs : undefined, rowSpan: c.rs > 1 ? c.rs : undefined, width: { size: w, type: D.WidthType.DXA } });
        });
        rows.push(new D.TableRow({ children, cantSplit: true }));
    }
    const table = new D.Table({ rows, columnWidths: colTw, width: { size: colTw.reduce((a, b) => a + b, 0), type: D.WidthType.DXA }, borders });
    return first ? [new D.Paragraph({ pageBreakBefore: true, children: [] }), table] : [table];
}

export function buildDocx(D, pages, opt) {
    const levels = headingLevels(pages.flat().filter((b) => b.t === "para").map((b) => b.para));
    const [pw, ph] = opt.size || [595.28, 841.89];
    const widthTw = Math.round(pw * 20 - 2 * MARGIN);
    const contentPx = (widthTw / 20) * (96 / 72);
    const children = [];
    pages.forEach((blocks, pi) => {
        blocks.forEach((b, bi) => {
            const breakBefore = opt.breaks && pi > 0 && bi === 0;
            if (b.t === "pic") {
                let w = b.pic.wPt * (96 / 72), h = b.pic.hPt * (96 / 72);
                if (w > contentPx) { h *= contentPx / w; w = contentPx; }
                children.push(new D.Paragraph({ pageBreakBefore: breakBefore, children: [new D.ImageRun({ type: b.pic.type, data: b.pic.data, transformation: { width: Math.round(w), height: Math.round(h) } })] }));
            } else if (b.t === "table") {
                children.push(...tableOf(D, b.table, widthTw, breakBefore));
                children.push(new D.Paragraph({ children: [] })); // Word needs a paragraph between two tables
            } else if (b.t === "para") {
                const p = b.para;
                const level = levels.get(Math.round(p.size * 2) / 2);
                children.push(new D.Paragraph({ heading: level ? D.HeadingLevel["HEADING_" + level] : undefined, pageBreakBefore: breakBefore, spacing: { after: 120 }, children: p.runs.map((r) => runOf(D, r, level)) }));
            }
        });
    });
    if (!children.length) children.push(new D.Paragraph({ children: [new D.TextRun("This PDF had no text or pictures DocTools could read.")] }));
    return new D.Document({
        creator: "DocTools",
        styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
        sections: [{ properties: { page: { size: { width: Math.round(pw * 20), height: Math.round(ph * 20) }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } }, children }],
    });
}
