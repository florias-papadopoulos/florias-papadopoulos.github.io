// DocTools tool: Split PDF. Chosen ranges (each its own file, or all in one), every N pages, or one file per page.
// More than one file comes as a ZIP (each file can still go on with "Continue with").
import { parseRanges, everyN, perPage, pagesOf, rangeName } from "../core/ranges.js";
import { pdfResult, zipOrOne, steps } from "./common.js";

export default {
    accept: ["pdf"], types: ".pdf,application/pdf", multi: false, pages: true, unlock: true,
    drop: "Choose a PDF file", wrong: "Split PDF takes a PDF file.", runLabel: "Split",
    setup(ctx) {
        const { el, choice } = ctx.ui;
        const s = ctx.state;
        s.mode = "ranges";
        const modes = choice("How to split", "dt-split", [
            { value: "ranges", label: "Pages I choose" },
            { value: "every", label: "Every few pages" },
            { value: "each", label: "Every page on its own" },
        ], s.mode, (v) => { s.mode = v; show(); ctx.stale(); });
        ctx.opts.appendChild(modes);
        s.rangesRow = el("div", "dt-row");
        s.ranges = el("input", "dt-text");
        s.ranges.type = "text";
        s.ranges.placeholder = "for example 1-3, 7, 9-";
        s.ranges.setAttribute("aria-label", "Pages");
        s.ranges.addEventListener("input", () => { s.ranges.classList.remove("dt-bad"); ctx.stale(); });
        s.rangesRow.appendChild(ctx.ui.field("Pages", s.ranges));
        const one = el("label", "dt-check");
        s.one = el("input");
        s.one.type = "checkbox";
        one.appendChild(s.one);
        one.appendChild(el("span", null, "Put all of them into one PDF"));
        s.rangesRow.appendChild(one);
        s.rangesRow.appendChild(el("p", "dt-hint", "Each range becomes its own PDF: 1-3, 7 gives two files. A range that ends with a dash runs to the last page."));
        ctx.opts.appendChild(s.rangesRow);
        s.everyRow = el("div", "dt-row");
        s.every = el("input", "dt-num");
        s.every.type = "number"; s.every.min = "1"; s.every.value = "2"; s.every.inputMode = "numeric";
        s.everyRow.appendChild(ctx.ui.field("Pages in each file", s.every));
        ctx.opts.appendChild(s.everyRow);
        s.info = el("p", "dt-hint");
        ctx.opts.appendChild(s.info);
        const show = () => { s.rangesRow.hidden = s.mode !== "ranges"; s.everyRow.hidden = s.mode !== "every"; };
        show();
    },
    changed(ctx) {
        const inp = ctx.inputs[0];
        ctx.state.info.textContent = inp && inp.pages ? "This PDF has " + inp.pages + " page" + (inp.pages === 1 ? "" : "s") + "." : "";
    },
    async run(ctx) {
        const s = ctx.state, inp = ctx.inputs[0], n = inp.pages;
        if (!n) throw new Error("the page count is not known yet");
        let ranges, together = false;
        if (s.mode === "ranges") {
            const r = parseRanges(s.ranges.value, n);
            if (r.error) { s.ranges.classList.add("dt-bad"); s.ranges.focus(); ctx.message(r.error, true); return null; }
            ranges = r.ranges;
            together = s.one.checked;
        } else ranges = s.mode === "every" ? everyN(n, +s.every.value || 1) : perPage(n);
        const groups = together ? [pagesOf(ranges).map((p) => p - 1)] : ranges.map(([a, b]) => pagesOf([[a, b]]).map((p) => p - 1));
        const bytes = inp.bytes.slice(0);
        const outs = await ctx.engines.work("split", { bytes, groups }, [bytes], steps(ctx, "Making the files"));
        const name = ctx.ui.base(inp.name);
        const files = outs.map((data, k) => ({
            name: together ? name + "-selected.pdf" : name + "-" + rangeName(ranges[k]) + ".pdf", data, type: "pdf",
        }));
        if (files.length === 1) return [pdfResult(files[0].name, files[0].data, groups[0].length + " page" + (groups[0].length === 1 ? "" : "s") + ".")];
        ctx.progress("Packing the ZIP file...", 0, 0);
        return [await zipOrOne(ctx, files, name + "-split.zip", files.length + " PDFs in one ZIP file. The preview shows the first.", { pdf: files[0].data })];
    },
};
