// DocTools tool: Merge PDFs. The files in the order of the list, one after the other, in one PDF (work/edit.js).
import { pdfResult, hint, steps } from "./common.js";

export default {
    accept: ["pdf"], types: ".pdf,application/pdf", multi: true, order: true, pages: true, unlock: true,
    drop: "Choose PDF files", wrong: "Merge PDFs takes PDF files.", runLabel: "Merge",
    min: 2, minText: "Choose at least two PDFs to merge.",
    setup(ctx) {
        hint(ctx, "The files are joined in the order of the list. Drag a file, or use its arrows, to move it.");
    },
    async run(ctx) {
        const ins = ctx.inputs;
        const files = ins.map((i) => ({ name: i.name, bytes: i.bytes.slice(0) }));
        const out = await ctx.engines.work("merge", { files }, files.map((f) => f.bytes), steps(ctx, "Merging"));
        const pages = ins.reduce((n, i) => n + (i.pages || 0), 0);
        return [pdfResult(ctx.ui.base(ins[0].name) + "-merged.pdf", out, ins.length + " files, " + pages + " pages.")];
    },
};
