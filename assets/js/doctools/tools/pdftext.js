// DocTools tools: the text pieces of a PDF page, read by pdf.js, in PDF coordinates (y up), for PDF to text and
// PDF to Word.
//   pageItems(page, withFonts) -> [{ str, x, y, w, size, eol, font, bold, italic, family }]
// withFonts: also bold, italic and a font family for Word (from the font's own flags, else from its name). The
// caller reads the page's operator list first (page.getOperatorList()): that is when pdf.js loads the fonts.

export async function pageItems(page, withFonts) {
    const tc = await page.getTextContent();
    const fonts = new Map();
    const fontInfo = (name) => {
        if (fonts.has(name)) return fonts.get(name);
        let f = null;
        try { f = page.commonObjs.has(name) ? page.commonObjs.get(name) : null; } catch (e) { f = null; }
        const style = tc.styles[name] || {};
        // the font's own name (e.g. "ABCDEF+Times-Bold", "CMBX12") needs fontExtraProperties when opening the PDF
        const label = String((f && f.name) || "") + " " + String(style.fontFamily || "");
        const info = {
            bold: !!(f && (f.bold || f.black)) || /bold|black|heavy|semibold|demi|cmbx|cmb\d/i.test(label),
            italic: !!(f && f.italic) || /italic|oblique|cmti|cmsl|cmmi|slanted/i.test(label),
            family: (f && f.isMonospace) || /mono|courier|cmtt/i.test(label) || style.fontFamily === "monospace" ? "Courier New"
                : (f && f.isSerifFont) || style.fontFamily === "serif" || /times|serif|roman|cmr|lmroman|georgia|garamond|minion|palatino|cambria/i.test(label) ? "Times New Roman" : "Arial",
        };
        fonts.set(name, info);
        return info;
    };
    const out = [];
    for (const it of tc.items) {
        if (typeof it.str !== "string") continue; // marked content
        const t = it.transform;
        const size = Math.hypot(t[2], t[3]) || Math.hypot(t[0], t[1]) || 10;
        const f = withFonts ? fontInfo(it.fontName) : {};
        out.push({ str: it.str, x: t[4], y: t[5], w: it.width, size, eol: !!it.hasEOL, font: it.fontName, bold: f.bold, italic: f.italic, family: f.family });
    }
    return out;
}
