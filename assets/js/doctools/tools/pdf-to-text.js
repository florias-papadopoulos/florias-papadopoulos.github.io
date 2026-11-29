// DocTools tool: PDF to text. The text of each page, read by pdf.js, in lines in the order the PDF gives them
// (core/text.js), as one .txt file or one per page in a ZIP. UTF-8.
import { groupLines, linesToText } from "../core/text.js";
import { pageItems } from "./pdftext.js";
import { zipOrOne } from "./common.js";

export default {
    accept: ["pdf"], types: ".pdf,application/pdf", multi: false, pages: true,
    drop: "Choose a PDF file", wrong: "PDF to text takes a PDF file.", runLabel: "Get the text",
    setup(ctx) {
        const { el, choice } = ctx.ui;
        const s = ctx.state;
        s.split = choice("Result", "dt-txt", [
            { value: "one", label: "One text file" }, { value: "pages", label: "One file per page (ZIP)" },
        ], "one", () => ctx.stale());
        ctx.opts.appendChild(s.split);
        const lab = el("label", "dt-check");
        s.marks = el("input");
        s.marks.type = "checkbox";
        s.marks.checked = true;
        s.marks.addEventListener("change", () => ctx.stale());
        lab.appendChild(s.marks);
        lab.appendChild(el("span", null, "Write the page number above each page"));
        ctx.opts.appendChild(lab);
    },
    async run(ctx) {
        const s = ctx.state, inp = ctx.inputs[0];
        const doc = await ctx.pdf(inp);
        const n = doc.numPages, texts = [];
        for (let i = 1; i <= n; i++) {
            ctx.progress("Reading page " + i + " of " + n + "...", i - 1, n);
            const page = await doc.getPage(i);
            texts.push(linesToText(groupLines(await pageItems(page, false))));
            page.cleanup();
        }
        const name = ctx.ui.base(inp.name);
        const words = texts.join(" ").split(/\s+/).filter(Boolean).length;
        let note = words + " words from " + n + " page" + (n === 1 ? "" : "s") + ".";
        if (!words) note = "No text found: this PDF seems to be made of pictures only (a scan, for example). Reading text from pictures (OCR) is not part of DocTools yet.";
        const enc = new TextEncoder();
        const head = (i) => (s.marks.checked ? "[Page " + i + "]\n\n" : "");
        if (s.split.value() === "pages") {
            const pad = String(n).length;
            const files = texts.map((t, k) => ({ name: name + "-page-" + String(k + 1).padStart(pad, "0") + ".txt", data: enc.encode(head(k + 1) + t + "\n"), type: "text" }));
            return [await zipOrOne(ctx, files, name + "-text.zip", note, { text: texts[0] || "" })];
        }
        const all = texts.map((t, k) => head(k + 1) + t).join("\n\n\n") + "\n";
        return [await zipOrOne(ctx, [{ name: name + ".txt", data: enc.encode(all), type: "text" }], "", note, { text: all })];
    },
};
