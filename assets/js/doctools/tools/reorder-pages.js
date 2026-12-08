// DocTools tool: Reorder pages (and delete some). The grid of pages (pages.js) is dragged into a new order.
import { pageGrid } from "./pages.js";
import { pdfResult, hint } from "./common.js";

export default {
    accept: ["pdf"], types: ".pdf,application/pdf", multi: false, pages: true, unlock: true,
    drop: "Choose a PDF file", wrong: "Reorder pages takes a PDF file.", runLabel: "Save the new order",
    setup(ctx) {
        hint(ctx, "Drag a page to its new place (on a phone: hold it a moment first), or use its arrows. × deletes a page.");
        ctx.state.grid = pageGrid(ctx, { reorder: true });
    },
    async changed(ctx, how) {
        if (!how.orderOnly) await ctx.state.grid.build(ctx.inputs[0]);
    },
    leave(ctx) { ctx.state.grid.clear(); },
    async run(ctx) {
        const inp = ctx.inputs[0];
        const order = ctx.state.grid.order();
        ctx.progress("Writing the PDF...", 0, 0);
        const bytes = inp.bytes.slice(0);
        const out = await ctx.engines.work("organize", { bytes, order }, [bytes]);
        const deleted = inp.pages - order.length;
        const note = order.length + " pages" + (deleted ? ", " + deleted + " deleted: they are not in the new file at all." : ".");
        return [pdfResult(ctx.ui.base(inp.name) + "-reordered.pdf", out, note)];
    },
};
