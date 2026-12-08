// DocTools tool: Rotate pages. Every page, or single pages, a quarter turn left or right or upside down.
import { pageGrid } from "./pages.js";
import { pdfResult, hint } from "./common.js";

export default {
    accept: ["pdf"], types: ".pdf,application/pdf", multi: false, pages: true, unlock: true,
    drop: "Choose a PDF file", wrong: "Rotate pages takes a PDF file.", runLabel: "Save the turned pages",
    setup(ctx) {
        hint(ctx, "Turn every page with the buttons above the pages, or one page with the arrows under it.");
        ctx.state.grid = pageGrid(ctx, { rotate: true });
    },
    async changed(ctx, how) {
        if (!how.orderOnly) await ctx.state.grid.build(ctx.inputs[0]);
    },
    leave(ctx) { ctx.state.grid.clear(); },
    async run(ctx) {
        const inp = ctx.inputs[0];
        const order = ctx.state.grid.order();
        const turned = order.filter((o) => o.r).length;
        if (!turned) { ctx.message("No page is turned yet: use the arrows first.", true); return null; }
        ctx.progress("Writing the PDF...", 0, 0);
        const bytes = inp.bytes.slice(0);
        const out = await ctx.engines.work("organize", { bytes, order }, [bytes]);
        return [pdfResult(ctx.ui.base(inp.name) + "-rotated.pdf", out, turned + " of " + order.length + " pages turned.")];
    },
};
