// DocTools tool: PDF to images. Each chosen page drawn by pdf.js at the chosen resolution, saved as JPEG or PNG by
// the browser; more than one picture comes as a ZIP.
import { parseRanges, pagesOf } from "../core/ranges.js";
import { renderPage } from "../core/preview.js";
import { zipOrOne, toBlob } from "./common.js";

const MAX_PIXELS = 16e6; // the biggest canvas phones allow (iPhones: 16.7 million pixels)

export default {
    accept: ["pdf"], types: ".pdf,application/pdf", multi: false, pages: true,
    drop: "Choose a PDF file", wrong: "PDF to images takes a PDF file.", runLabel: "Make the pictures",
    setup(ctx) {
        const { el, choice, select } = ctx.ui;
        const s = ctx.state;
        s.format = choice("Format", "dt-fmt", [
            { value: "jpeg", label: "JPEG (photos, small files)" },
            { value: "png", label: "PNG (sharp text, bigger files)" },
        ], "jpeg", () => ctx.stale());
        ctx.opts.appendChild(s.format);
        s.dpi = select("Resolution", [
            { value: "72", label: "72 dpi: small, for the screen" },
            { value: "150", label: "150 dpi: good for most uses" },
            { value: "300", label: "300 dpi: for printing" },
        ], "150", () => ctx.stale());
        ctx.opts.appendChild(s.dpi);
        s.which = choice("Pages", "dt-which", [{ value: "all", label: "All pages" }, { value: "some", label: "These pages:" }], "all", (v) => { s.ranges.hidden = v !== "some"; if (v === "some") s.ranges.focus(); ctx.stale(); });
        ctx.opts.appendChild(s.which);
        s.ranges = el("input", "dt-text");
        s.ranges.type = "text";
        s.ranges.placeholder = "for example 1-3, 7";
        s.ranges.setAttribute("aria-label", "Pages");
        s.ranges.hidden = true;
        s.ranges.addEventListener("input", () => s.ranges.classList.remove("dt-bad"));
        s.which.appendChild(s.ranges);
    },
    async run(ctx) {
        const s = ctx.state, inp = ctx.inputs[0];
        const doc = await ctx.pdf(inp);
        const n = doc.numPages;
        let pages = Array.from({ length: n }, (_, i) => i + 1);
        if (s.which.value() === "some") {
            const r = parseRanges(s.ranges.value, n);
            if (r.error) { s.ranges.classList.add("dt-bad"); ctx.message(r.error, true); return null; }
            pages = pagesOf(r.ranges);
        }
        const type = s.format.value(), dpi = +s.dpi.value();
        const ext = type === "jpeg" ? "jpg" : "png";
        const name = ctx.ui.base(inp.name);
        const pad = String(n).length;
        const files = [], blobs = [];
        let capped = false;
        const canvas = document.createElement("canvas");
        for (let k = 0; k < pages.length; k++) {
            ctx.progress("Drawing page " + pages[k] + " (" + (k + 1) + " of " + pages.length + ")...", k, pages.length);
            const page = await doc.getPage(pages[k]);
            const vp = page.getViewport({ scale: 1 });
            let scale = dpi / 72;
            const px = vp.width * vp.height * scale * scale;
            if (px > MAX_PIXELS) { scale *= Math.sqrt(MAX_PIXELS / px); capped = true; }
            await renderPage(page, scale, canvas);
            page.cleanup();
            const blob = await toBlob(canvas, "image/" + type, 0.9);
            blobs.push(blob);
            files.push({ name: name + "-page-" + String(pages[k]).padStart(pad, "0") + "." + ext, data: new Uint8Array(await blob.arrayBuffer()), type });
        }
        canvas.width = canvas.height = 1;
        let note = files.length + " picture" + (files.length === 1 ? "" : "s") + " at " + dpi + " dpi" + (files.length > 1 ? ", in one ZIP file." : ".");
        if (capped) note += " Very big pages were drawn a little smaller, to stay within what browsers can draw.";
        ctx.progress("Packing...", 0, 0);
        return [await zipOrOne(ctx, files, name + "-pictures.zip", note, { images: blobs })];
    },
};
