// DocTools: picture sizes and the EXIF turn of photos, from the file's bytes. Pure, tested in test/logic.mjs.
//   imageInfo(bytes, type) -> { w, h, orient }  (pixels as stored; orient = EXIF orientation 1..8, 1 if none)
//   shown(info) -> { w, h } as the picture is meant to be seen (orientations 5 to 8 swap width and height)
//   orientMatrix(orient, x, y, W, H) -> [a, b, c, d, e, f]: the PDF matrix that draws the stored picture (the unit
//       square, first row at the top) upright into the box x, y, W, H (W x H = the shown size)

const u16be = (u8, i) => (u8[i] << 8) | u8[i + 1];
const u32be = (u8, i) => ((u8[i] << 24) | (u8[i + 1] << 16) | (u8[i + 2] << 8) | u8[i + 3]) >>> 0;
const u16le = (u8, i) => u8[i] | (u8[i + 1] << 8);
const u24le = (u8, i) => u8[i] | (u8[i + 1] << 8) | (u8[i + 2] << 16);
const i32le = (u8, i) => u8[i] | (u8[i + 1] << 8) | (u8[i + 2] << 16) | (u8[i + 3] << 24);

export function imageInfo(u8, type) {
    if (type === "png" && u8.length >= 24) return { w: u32be(u8, 16), h: u32be(u8, 20), orient: 1 };
    if (type === "gif" && u8.length >= 10) return { w: u16le(u8, 6), h: u16le(u8, 8), orient: 1 };
    if (type === "bmp" && u8.length >= 26) return { w: Math.abs(i32le(u8, 18)), h: Math.abs(i32le(u8, 22)), orient: 1 };
    if (type === "webp" && u8.length >= 30) {
        const chunk = String.fromCharCode(u8[12], u8[13], u8[14], u8[15]);
        if (chunk === "VP8X") return { w: 1 + u24le(u8, 24), h: 1 + u24le(u8, 27), orient: 1 };
        if (chunk === "VP8L") {
            const b = u8[21] | (u8[22] << 8) | (u8[23] << 16) | (u8[24] << 24);
            return { w: 1 + (b & 0x3fff), h: 1 + ((b >> 14) & 0x3fff), orient: 1 };
        }
        if (chunk === "VP8 ") return { w: u16le(u8, 26) & 0x3fff, h: u16le(u8, 28) & 0x3fff, orient: 1 };
    }
    if (type === "jpeg") return jpegInfo(u8);
    return null;
}

const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

function jpegInfo(u8) {
    let i = 2, orient = 1, w = 0, h = 0;
    while (i + 4 <= u8.length) {
        if (u8[i] !== 0xff) break;
        const m = u8[i + 1];
        if (m === 0xff) { i++; continue; } // fill byte
        if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { i += 2; continue; }
        if (m === 0xd9 || m === 0xda) break; // end, or the picture data starts
        const len = u16be(u8, i + 2);
        if (m === 0xe1 && len >= 16 && String.fromCharCode(u8[i + 4], u8[i + 5], u8[i + 6], u8[i + 7]) === "Exif") {
            orient = exifOrientation(u8, i + 10, i + 2 + len) || orient;
        }
        if (SOF.has(m) && i + 9 <= u8.length) { h = u16be(u8, i + 5); w = u16be(u8, i + 7); }
        if (w && orient !== 1) break;
        i += 2 + len;
    }
    return w ? { w, h, orient } : null;
}

// the Orientation tag (0x0112) of the first IFD of a TIFF block starting at t
function exifOrientation(u8, t, end) {
    const le = u8[t] === 0x49 && u8[t + 1] === 0x49;
    const r16 = (i) => (le ? u8[i] | (u8[i + 1] << 8) : (u8[i] << 8) | u8[i + 1]);
    const r32 = (i) => (le ? (u8[i] | (u8[i + 1] << 8) | (u8[i + 2] << 16) | (u8[i + 3] << 24)) >>> 0 : u32be(u8, i));
    if (!le && !(u8[t] === 0x4d && u8[t + 1] === 0x4d)) return 0;
    const ifd = t + r32(t + 4);
    if (ifd + 2 > end) return 0;
    const count = r16(ifd);
    for (let k = 0; k < count; k++) {
        const e = ifd + 2 + 12 * k;
        if (e + 12 > end) return 0;
        if (r16(e) === 0x0112) { const v = r16(e + 8); return v >= 1 && v <= 8 ? v : 0; }
    }
    return 0;
}

export const shown = (info) => (info.orient >= 5 ? { w: info.h, h: info.w } : { w: info.w, h: info.h });

// where the stored picture's top left, top right and bottom left corners land in the shown box, per orientation
const CORNERS = {
    1: ["TL", "TR", "BL"], 2: ["TR", "TL", "BR"], 3: ["BR", "BL", "TR"], 4: ["BL", "BR", "TL"],
    5: ["TL", "BL", "TR"], 6: ["TR", "BR", "TL"], 7: ["BR", "TR", "BL"], 8: ["BL", "TL", "BR"],
};

export function orientMatrix(orient, x, y, W, H) {
    const at = { TL: [x, y + H], TR: [x + W, y + H], BL: [x, y], BR: [x + W, y] };
    const [tl, tr, bl] = (CORNERS[orient] || CORNERS[1]).map((k) => at[k]);
    // unit square: stored top left (0,1), top right (1,1), bottom left (0,0)
    return [tr[0] - tl[0], tr[1] - tl[1], tl[0] - bl[0], tl[1] - bl[1], bl[0], bl[1]];
}
