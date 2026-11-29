// DocTools tools: small helpers shared by the tool modules (not by Compress PDF, which only uses ctx).
//   pdfResult(name, bytes, note) -> a result for the core: Download, preview of the first pages, Continue with
//   zipOrOne(ctx, files, zipName, note) -> one result: the single file, or a ZIP of all of them (each still
//       handed on by "Continue with")
//   toBlob(canvas, type, quality) -> Promise<Blob>
//   hint(ctx, text) -> a short line in the options box

export function pdfResult(name, bytes, note) {
    return { name, blob: new Blob([bytes], { type: "application/pdf" }), kind: "pdf", type: "pdf", note, preview: { pdf: bytes } };
}

export async function zipOrOne(ctx, files, zipName, note, preview) {
    if (files.length === 1) {
        const f = files[0];
        return { name: f.name, blob: new Blob([f.data], { type: ctx.mime(f.type) }), kind: f.type, type: f.type, note, preview };
    }
    const blob = await ctx.engines.zip(files);
    return {
        name: zipName, blob, kind: "zip", note, preview,
        items: files.map((f) => ({ name: f.name, type: f.type, blob: new Blob([f.data], { type: ctx.mime(f.type) }) })),
    };
}

export function toBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("the browser could not encode the picture"))), type, quality));
}

export function hint(ctx, text) {
    const p = ctx.ui.el("p", "dt-hint", text);
    ctx.opts.appendChild(p);
    return p;
}

// the progress callback for a worker job: "Merging (2 of 5)..." then "Writing the PDF..."
export const steps = (ctx, label) => (phase, done, total) =>
    ctx.progress(phase === "save" ? "Writing the PDF..." : label + " (" + done + " of " + total + ")...", phase === "save" ? 0 : done, phase === "save" ? 0 : total);
