// DocTools: what a file is, from its first bytes (never from its name alone). Pure, tested in test/logic.mjs.
//   sniff(bytes: Uint8Array) -> "pdf" | "jpeg" | "png" | "webp" | "gif" | "bmp" | "docx" | "xlsx" | "pptx" | "odf"
//                               | "zip" | "ole" | "text" | "unknown"
//   kindOf(type) -> "pdf" | "image" | "docx" | "text" | null   (what the tools accept)
//   describe(type) -> a short name for people ("a PDF", "a Word document", ...)

const ascii = (u8, i, s) => {
    if (i + s.length > u8.length) return false;
    for (let k = 0; k < s.length; k++) if (u8[i + k] !== s.charCodeAt(k)) return false;
    return true;
};
const u16le = (u8, i) => u8[i] | (u8[i + 1] << 8);
const u32le = (u8, i) => (u8[i] | (u8[i + 1] << 8) | (u8[i + 2] << 16) | (u8[i + 3] << 24)) >>> 0;

export function sniff(u8) {
    if (!u8 || !u8.length) return "unknown";
    if (ascii(u8, 0, "%PDF-")) return "pdf";
    if (u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff) return "jpeg";
    if (ascii(u8, 0, "\x89PNG\r\n\x1a\n")) return "png";
    if (ascii(u8, 0, "RIFF") && ascii(u8, 8, "WEBP")) return "webp";
    if (ascii(u8, 0, "GIF87a") || ascii(u8, 0, "GIF89a")) return "gif";
    // BMP: "BM", then the size of the second header at 14 is one of the known ones
    if (ascii(u8, 0, "BM") && u8.length > 30 && [12, 40, 52, 56, 64, 108, 124].indexOf(u32le(u8, 14)) >= 0) return "bmp";
    if (ascii(u8, 0, "PK\x03\x04") || ascii(u8, 0, "PK\x05\x06")) return zipKind(u8);
    if (ascii(u8, 0, "\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1")) return "ole";
    // a PDF may start with a few bytes of junk before %PDF- (allowed within the first 1024 bytes)
    const lim = Math.min(u8.length - 5, 1024);
    for (let i = 1; i <= lim; i++) if (u8[i] === 0x25 && ascii(u8, i, "%PDF-")) return "pdf";
    if (looksText(u8)) return "text";
    return "unknown";
}

// the names inside a ZIP, read from its central directory (or from the local headers if that is missing)
export function zipNames(u8) {
    const names = [];
    const dec = (i, n) => { let s = ""; for (let k = 0; k < n && i + k < u8.length; k++) s += String.fromCharCode(u8[i + k]); return s; };
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
        if (u8[i] === 0x50 && u8[i + 1] === 0x4b && u8[i + 2] === 5 && u8[i + 3] === 6) { eocd = i; break; }
    }
    if (eocd >= 0) {
        let p = u32le(u8, eocd + 16);
        const count = u16le(u8, eocd + 10);
        for (let k = 0; k < count && p + 46 <= u8.length; k++) {
            if (u32le(u8, p) !== 0x02014b50) break;
            const n = u16le(u8, p + 28), x = u16le(u8, p + 30), c = u16le(u8, p + 32);
            names.push(dec(p + 46, n));
            p += 46 + n + x + c;
        }
        if (names.length) return names;
    }
    let p = 0;
    while (p + 30 <= u8.length && u32le(u8, p) === 0x04034b50 && names.length < 2000) {
        const size = u32le(u8, p + 18), n = u16le(u8, p + 26), x = u16le(u8, p + 28);
        names.push(dec(p + 30, n));
        if (u16le(u8, p + 6) & 8 && size === 0) break; // sizes come after the data: cannot walk on
        p += 30 + n + x + size;
    }
    return names;
}

function zipKind(u8) {
    const names = zipNames(u8);
    if (names.indexOf("word/document.xml") >= 0) return "docx";
    if (names.some((n) => n.indexOf("xl/") === 0)) return "xlsx";
    if (names.some((n) => n.indexOf("ppt/") === 0)) return "pptx";
    if (names[0] === "mimetype") return "odf";
    return "zip";
}

// text: a byte-order mark, or no NUL bytes and almost no control characters in the first 64 KB
export function looksText(u8) {
    if (ascii(u8, 0, "\xef\xbb\xbf") || ascii(u8, 0, "\xff\xfe") || ascii(u8, 0, "\xfe\xff")) return true;
    const n = Math.min(u8.length, 65536);
    let ctl = 0;
    for (let i = 0; i < n; i++) {
        const b = u8[i];
        if (b === 0) return false;
        if (b < 32 && b !== 9 && b !== 10 && b !== 13 && b !== 12 && b !== 27) ctl++;
    }
    return ctl <= n / 100;
}

const KINDS = { pdf: "pdf", jpeg: "image", png: "image", webp: "image", gif: "image", bmp: "image", docx: "docx", text: "text" };
export const kindOf = (type) => KINDS[type] || null;

const NAMES = {
    pdf: "a PDF", jpeg: "a JPEG picture", png: "a PNG picture", webp: "a WebP picture", gif: "a GIF picture",
    bmp: "a BMP picture", docx: "a Word document (.docx)", xlsx: "an Excel workbook (.xlsx)",
    pptx: "a PowerPoint file (.pptx)", odf: "an OpenDocument file (.odt, .ods, .odp)", zip: "a ZIP archive",
    ole: "an old Office file (.doc, .xls or .ppt)", text: "a text file", unknown: "a file DocTools does not know",
};
export const describe = (type) => NAMES[type] || NAMES.unknown;
