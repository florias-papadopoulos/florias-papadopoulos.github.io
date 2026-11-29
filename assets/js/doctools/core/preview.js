// DocTools: small pictures of pages and results, drawn into <canvas> elements (the page's CSP allows no blob:
// pictures, and none are needed).
//   renderPage(pdfPage, scale, canvas?) -> canvas with the page drawn on white
//   thumb(pdfPage, width) -> canvas about `width` CSS pixels wide (sharp on high-density screens)
//   pdfPreview(engines, bytes, box, max) -> draws the first `max` pages of a PDF into box; returns the page count
//   imagePreview(blobs, box, max) -> draws up to `max` pictures into box
//   textPreview(text, box) -> the start of a text

import { el } from "./ui.js";

export async function renderPage(page, scale, canvas) {
    const vp = page.getViewport({ scale });
    canvas = canvas || document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(vp.width));
    canvas.height = Math.max(1, Math.floor(vp.height));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp, background: "#fff" }).promise;
    return canvas;
}

export async function thumb(page, width) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = page.getViewport({ scale: 1 }).width;
    const c = await renderPage(page, (width * dpr) / w);
    c.className = "dt-thumb";
    c.style.width = width + "px";
    return c;
}

export async function pdfPreview(engines, bytes, box, max) {
    const doc = await engines.openPdf(bytes);
    try {
        const n = doc.numPages;
        for (let i = 1; i <= Math.min(n, max); i++) {
            const page = await doc.getPage(i);
            const fig = el("figure", "dt-pv");
            fig.appendChild(await thumb(page, 120));
            fig.appendChild(el("figcaption", null, String(i)));
            box.appendChild(fig);
            page.cleanup();
        }
        if (n > max) box.appendChild(el("span", "dt-pv-more", "and " + (n - max) + " more page" + (n - max === 1 ? "" : "s")));
        return n;
    } finally {
        doc.loadingTask.destroy();
    }
}

export async function imagePreview(blobs, box, max) {
    for (const b of blobs.slice(0, max)) {
        let bmp;
        try { bmp = await createImageBitmap(b); } catch (e) { continue; }
        const w = 120, bw = bmp.width, s = Math.min(1, w / bw) * Math.min(2, window.devicePixelRatio || 1);
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(bmp.width * s));
        c.height = Math.max(1, Math.round(bmp.height * s));
        c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
        if (bmp.close) bmp.close();
        c.className = "dt-thumb";
        c.style.width = Math.min(w, bw) + "px";
        const fig = el("figure", "dt-pv");
        fig.appendChild(c);
        box.appendChild(fig);
    }
    if (blobs.length > max) box.appendChild(el("span", "dt-pv-more", "and " + (blobs.length - max) + " more"));
}

export function textPreview(text, box) {
    const pre = el("pre", "dt-pv-text", text.length > 3000 ? text.slice(0, 3000) + "\n..." : text);
    box.appendChild(pre);
}
