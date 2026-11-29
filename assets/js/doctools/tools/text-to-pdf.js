// DocTools tool: Text to PDF. A plain text file set in Liberation Sans or Courier, lines broken to fit the page; a
// form feed character starts a new page (work/make.js).
import { decodeText } from "../core/text.js";
import { pdfResult } from "./common.js";

export default {
    accept: ["text"], types: ".txt,.text,.md,.csv,.log,text/plain", multi: false,
    drop: "Choose a text file", wrong: "Text to PDF takes a plain text file (.txt).", runLabel: "Make the PDF",
    setup(ctx) {
        const { choice, select } = ctx.ui;
        const s = ctx.state;
        s.size = choice("Page size", "dt-psize", [{ value: "a4", label: "A4" }, { value: "letter", label: "US Letter" }], "a4", () => ctx.stale());
        ctx.opts.appendChild(s.size);
        s.font = choice("Font", "dt-font", [
            { value: "sans", label: "Liberation Sans" },
            { value: "mono", label: "Courier, every letter the same width (Western letters only)" },
        ], "sans", () => ctx.stale());
        ctx.opts.appendChild(s.font);
        s.fs = select("Font size", ["9", "10", "11", "12", "14"].map((v) => ({ value: v, label: v + " pt" })), "11", () => ctx.stale());
        ctx.opts.appendChild(s.fs);
    },
    async run(ctx) {
        const s = ctx.state, inp = ctx.inputs[0];
        ctx.progress("Reading the text...", 0, 0);
        const text = decodeText(new Uint8Array(inp.bytes));
        const opt = { size: s.size.value(), fontSize: +s.fs.value(), mono: s.font.value() === "mono" };
        const out = await ctx.engines.work("text", { text, opt }, [], (ph, d, t) => ctx.progress(ph === "save" ? "Writing the PDF..." : "Setting the text...", ph === "save" ? 0 : d, ph === "save" ? 0 : t));
        const r = pdfResult(ctx.ui.base(inp.name) + ".pdf", out.bytes, text.split("\n").length + " lines.");
        if (out.note) r.warn = out.note;
        return [r];
    },
};
