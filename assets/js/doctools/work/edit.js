// DocTools worker: merge, split, reorder, rotate and delete pages with pdf-lib (MIT). L is the pdf-lib module.
//   merge(L, [{ name, bytes }], progress) -> Uint8Array
//   split(L, bytes, groups, progress) -> [Uint8Array]  (groups: arrays of 0-based page indices, one file each)
//   organize(L, bytes, order) -> Uint8Array            (order: [{ p: 0-based source page, r: 0|90|180|270 }])
//   pageCount(L, bytes) -> number
// Errors carry a code: LOCKED (encrypted), BROKEN (pdf-lib cannot read it).
//
// Copying pages: pdf-lib copies everything a page points to. A link to another page points to that page, which
// points to the whole page tree, so a one-page split of a thesis with links would carry the whole thesis hidden
// inside it (and a merge would carry a second copy). prepare() replaces each such page reference by the page's number
// before copying, and relink() points the links back at the new pages afterwards, or removes them when their page is
// not in the new file. Annotations also lose /P (their page) and form widgets their /Parent (the form field, which
// lists the widgets of other pages): form fields become plain drawings.

export function code(c, file, detail) {
    const e = new Error(detail || c);
    e.code = c;
    if (file) e.file = file;
    return e;
}

export async function load(L, bytes, name) {
    try {
        return await L.PDFDocument.load(bytes, { updateMetadata: false });
    } catch (e) {
        if (/encrypt/i.test(String(e && e.message))) throw code("LOCKED", name);
        throw code("BROKEN", name, String((e && e.message) || e));
    }
}

export async function pageCount(L, bytes) {
    return (await load(L, bytes)).getPageCount();
}

// the destination array of a link annotation (or of its GoTo action), resolved
function destOf(L, annot) {
    const { PDFName, PDFArray, PDFDict } = L;
    const d = annot.lookup(PDFName.of("Dest"));
    if (d instanceof PDFArray) return { arr: d, drop: () => annot.delete(PDFName.of("Dest")) };
    const a = annot.lookup(PDFName.of("A"));
    if (a instanceof PDFDict) {
        const ad = a.lookup(PDFName.of("D"));
        if (ad instanceof PDFArray) return { arr: ad, drop: () => annot.delete(PDFName.of("A")) };
    }
    return null;
}

function annotsOf(L, page) {
    const arr = page.node.lookup(L.PDFName.of("Annots"));
    const out = [];
    if (!(arr instanceof L.PDFArray)) return out;
    for (let i = 0; i < arr.size(); i++) {
        const a = arr.lookup(i);
        if (a instanceof L.PDFDict) out.push(a);
    }
    return out;
}

// once per loaded source: page references in links become page numbers, /P, /Parent of widgets and /B go
export function prepare(L, doc) {
    const { PDFName, PDFRef, PDFNumber } = L;
    const pages = doc.getPages();
    const index = new Map();
    pages.forEach((p, i) => index.set(p.ref.toString(), i));
    for (const page of pages) {
        page.node.delete(PDFName.of("B"));
        for (const a of annotsOf(L, page)) {
            a.delete(PDFName.of("P"));
            if (a.get(PDFName.of("Subtype")) === PDFName.of("Widget")) a.delete(PDFName.of("Parent"));
            const d = destOf(L, a);
            if (!d) continue;
            const first = d.arr.get(0);
            if (first instanceof PDFRef) {
                const i = index.get(first.toString());
                if (i === undefined) d.drop(); else d.arr.set(0, PDFNumber.of(i));
            }
        }
    }
}

// after copying: page numbers in links point at the new pages (map: source index -> new PDFPage)
function relink(L, pages, map) {
    for (const page of pages) {
        for (const a of annotsOf(L, page)) {
            const d = destOf(L, a);
            if (!d) continue;
            const first = d.arr.get(0);
            if (!(first instanceof L.PDFNumber)) continue;
            const target = map.get(first.asNumber());
            if (target) d.arr.set(0, target.ref); else d.drop();
        }
    }
}

// copy pages (0-based indices of a prepared source) to the end of out, links among them kept
export async function copyClean(L, out, src, indices) {
    const pages = await out.copyPages(src, indices);
    const map = new Map();
    pages.forEach((p, k) => { if (!map.has(indices[k])) map.set(indices[k], p); out.addPage(p); });
    relink(L, pages, map);
    return pages;
}

export async function merge(L, files, progress) {
    const out = await L.PDFDocument.create();
    for (let i = 0; i < files.length; i++) {
        const src = await load(L, files[i].bytes, files[i].name);
        prepare(L, src);
        await copyClean(L, out, src, src.getPageIndices());
        progress && progress("merge", i + 1, files.length);
    }
    progress && progress("save", 0, 1);
    return out.save();
}

export async function split(L, bytes, groups, progress) {
    const src = await load(L, bytes);
    prepare(L, src);
    const outs = [];
    for (let k = 0; k < groups.length; k++) {
        const out = await L.PDFDocument.create();
        await copyClean(L, out, src, groups[k]);
        outs.push(await out.save());
        progress && progress("split", k + 1, groups.length);
    }
    return outs;
}

export async function organize(L, bytes, order) {
    const src = await load(L, bytes);
    const n = src.getPageCount();
    const turn = (page, r) => { if (r) page.setRotation(L.degrees((((page.getRotation().angle + r) % 360) + 360) % 360)); };
    const kept = new Set(order.map((o) => o.p));
    if (kept.size === n && order.length === n) {
        // every page kept: rearranged inside the same file, so bookmarks, forms and links stay as they are
        const pages = src.getPages();
        for (let i = n - 1; i >= 0; i--) src.removePage(i);
        for (const o of order) { src.addPage(pages[o.p]); turn(pages[o.p], o.r); }
        return src.save();
    }
    // pages deleted: only the kept pages are copied into a new file, so nothing of the deleted ones stays inside it
    prepare(L, src);
    const out = await L.PDFDocument.create();
    const pages = await copyClean(L, out, src, order.map((o) => o.p));
    pages.forEach((p, k) => turn(p, order[k].r));
    return out.save();
}
