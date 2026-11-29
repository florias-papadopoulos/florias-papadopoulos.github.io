// DocTools tool: Images to PDF. One picture per page, in the order of the list. JPEG and PNG go into the PDF as
// they are (a photo's EXIF turn is applied by the PDF's drawing matrix, so nothing is re-encoded); WebP, GIF and BMP
// are first redrawn by the browser as PNG (with transparency) or JPEG (photos).
import { imageInfo } from "../core/images.js";
import { pdfResult, hint, toBlob, steps } from "./common.js";

const MARGINS = { none: 0, small: 28.35, big: 56.69 }; // 0, 1 cm, 2 cm

async function redraw(inp, mime) {
    const bmp = await createImageBitmap(new Blob([inp.bytes], { type: mime }));
    const c = document.createElement("canvas");
    c.width = bmp.width;
    c.height = bmp.height;
    const g = c.getContext("2d");
    g.drawImage(bmp, 0, 0);
    if (bmp.close) bmp.close();
    // transparent anywhere? then PNG, else JPEG (much smaller for photos)
    let alpha = false;
    const d = g.getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 255) { alpha = true; break; }
    const blob = await toBlob(c, alpha ? "image/png" : "image/jpeg", 0.92);
    const out = { bytes: new Uint8Array(await blob.arrayBuffer()), type: alpha ? "png" : "jpeg", w: c.width, h: c.height, orient: 1 };
    c.width = c.height = 1;
    return out;
}

export default {
    accept: ["image"], types: "image/jpeg,image/png,image/webp,image/gif,image/bmp,.jpg,.jpeg,.png,.webp,.gif,.bmp", multi: true, order: true,
    drop: "Choose pictures", wrong: "Images to PDF takes JPEG, PNG, WebP, GIF and BMP pictures.", runLabel: "Make the PDF",
    setup(ctx) {
        const { choice } = ctx.ui;
        const s = ctx.state;
        s.size = choice("Page size", "dt-size", [
            { value: "a4", label: "A4" }, { value: "letter", label: "US Letter" }, { value: "fit", label: "Same as each picture" },
        ], "a4", (v) => { s.orient.hidden = v === "fit"; ctx.stale(); });
        ctx.opts.appendChild(s.size);
        s.orient = choice("Orientation", "dt-orient", [
            { value: "auto", label: "As each picture" }, { value: "portrait", label: "Portrait" }, { value: "landscape", label: "Landscape" },
        ], "auto", () => ctx.stale());
        ctx.opts.appendChild(s.orient);
        s.margin = choice("Margins", "dt-margin", [
            { value: "none", label: "None" }, { value: "small", label: "Small (1 cm)" }, { value: "big", label: "Big (2 cm)" },
        ], "small", () => ctx.stale());
        ctx.opts.appendChild(s.margin);
        hint(ctx, "One picture per page, in the order of the list. Drag a picture, or use its arrows, to move it.");
    },
    changed(ctx) {
        let redo = false;
        for (const inp of ctx.inputs) {
            if (inp.info) continue;
            inp.info = imageInfo(new Uint8Array(inp.bytes), inp.type) || {};
            if (inp.info.w) { inp.dims = inp.info.w + " × " + inp.info.h; redo = true; }
        }
        if (redo) ctx.refresh();
    },
    async run(ctx) {
        const s = ctx.state, ins = ctx.inputs;
        const images = [];
        for (let k = 0; k < ins.length; k++) {
            const inp = ins[k];
            ctx.progress("Reading the pictures (" + (k + 1) + " of " + ins.length + ")...", k, ins.length);
            if (inp.type === "jpeg" || inp.type === "png") {
                const info = inp.info && inp.info.w ? inp.info : imageInfo(new Uint8Array(inp.bytes), inp.type) || {};
                images.push({ bytes: new Uint8Array(inp.bytes.slice(0)), type: inp.type, w: info.w, h: info.h, orient: info.orient || 1 });
            } else {
                try { images.push(await redraw(inp, "image/" + inp.type)); }
                catch (e) { throw new Error(inp.name + " could not be opened by this browser"); }
            }
        }
        const opt = { size: s.size.value(), orient: s.orient.value(), margin: MARGINS[s.margin.value()] };
        const out = await ctx.engines.work("images", { images, opt }, images.map((i) => i.bytes.buffer), steps(ctx, "Putting the pictures on pages"));
        return [pdfResult((ins.length > 1 ? "pictures" : ctx.ui.base(ins[0].name)) + ".pdf", out, ins.length + " page" + (ins.length === 1 ? "" : "s") + ".")];
    },
};
