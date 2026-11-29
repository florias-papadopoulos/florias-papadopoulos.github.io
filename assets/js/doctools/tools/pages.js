// DocTools tools: the grid of page pictures shared by Reorder pages and Rotate pages.
//   pageGrid(ctx, { reorder, rotate }) -> { build(input), order(), reset(), turnAll(deg) }
// The grid lives in ctx.view. Each tile is one page of the source (p, 0-based) with the turn added to it (r).
// Pictures are drawn by pdf.js only when a tile comes near the screen, one at a time.

import { thumb } from "../core/preview.js";

export function pageGrid(ctx, opt) {
    const { el, sortable } = ctx.ui;
    const box = ctx.view;
    let tiles = [], observer = null, queue = [], drawing = false, doc = null, token = 0;
    const grid = el("ol", "dt-grid");
    const bar = el("div", "dt-gridbar");
    const status = el("p", "dt-hint");

    const btn = (text, label, fn) => {
        const b = el("button", "dt-tbtn", text);
        b.type = "button";
        b.title = label;
        b.setAttribute("aria-label", label);
        b.addEventListener("click", (e) => { e.stopPropagation(); fn(); });
        return b;
    };

    function changed() {
        tiles.forEach((t, k) => { t.num.textContent = String(k + 1); });
        const del = (doc ? doc.numPages : 0) - tiles.length;
        const turned = tiles.filter((t) => t.r).length;
        const parts = [tiles.length + " page" + (tiles.length === 1 ? "" : "s")];
        if (del) parts.push(del + " deleted");
        if (turned) parts.push(turned + " turned");
        status.textContent = parts.join(", ") + ".";
        ctx.stale();
    }

    function turn(t, deg) {
        t.r = (((t.r + deg) % 360) + 360) % 360;
        t.frame.style.setProperty("--turn", t.r + "deg");
        t.frame.classList.toggle("dt-sideways", t.r % 180 !== 0);
    }

    function tile(p) {
        const t = { p, r: 0 };
        t.li = el("li", "dt-tile");
        t.frame = el("div", "dt-frame");
        t.li.appendChild(t.frame);
        const foot = el("div", "dt-tile-foot");
        t.num = el("span", "dt-tile-num");
        foot.appendChild(t.num);
        if (opt.rotate) {
            foot.appendChild(btn("⟲", "Turn page " + (p + 1) + " left", () => { turn(t, -90); changed(); }));
            foot.appendChild(btn("⟳", "Turn page " + (p + 1) + " right", () => { turn(t, 90); changed(); }));
        }
        if (opt.reorder) {
            foot.appendChild(btn("←", "Move page " + (p + 1) + " earlier", () => shift(t, -1)));
            foot.appendChild(btn("→", "Move page " + (p + 1) + " later", () => shift(t, 1)));
            foot.appendChild(btn("×", "Delete page " + (p + 1), () => {
                if (tiles.length === 1) { ctx.message("A PDF needs at least one page.", true); return; }
                tiles = tiles.filter((x) => x !== t);
                t.li.remove();
                changed();
            }));
        }
        t.li.appendChild(foot);
        t.li.title = "Page " + (p + 1) + " of the original";
        return t;
    }

    function shift(t, d) {
        const k = tiles.indexOf(t), j = k + d;
        if (j < 0 || j >= tiles.length) return;
        tiles.splice(k, 1);
        tiles.splice(j, 0, t);
        grid.insertBefore(t.li, d < 0 ? tiles[j + 1].li : tiles[j - 1].li.nextSibling);
        changed();
    }

    async function pump() {
        if (drawing) return;
        drawing = true;
        const my = token;
        while (queue.length && my === token) {
            const t = queue.shift();
            try {
                const page = await doc.getPage(t.p + 1);
                if (my !== token) break;
                const c = await thumb(page, 110);
                page.cleanup();
                if (my !== token) break;
                t.frame.appendChild(c);
            } catch (e) {
                t.frame.appendChild(el("span", "dt-hint", "no picture"));
            }
        }
        drawing = false;
    }

    function clear() {
        token++;
        queue = [];
        if (observer) observer.disconnect();
        observer = null;
        tiles = [];
        doc = null;
        box.textContent = "";
        grid.textContent = "";
    }

    async function build(input) {
        clear();
        if (!input) return;
        const my = token;
        status.textContent = "Reading the pages...";
        box.appendChild(bar);
        box.appendChild(status);
        box.appendChild(grid);
        try { doc = await ctx.pdf(input); } catch (e) { status.textContent = ""; return; }
        if (my !== token) return;
        for (let p = 0; p < doc.numPages; p++) {
            const t = tile(p);
            tiles.push(t);
            grid.appendChild(t.li);
        }
        observer = new IntersectionObserver((es) => {
            for (const e of es) {
                if (!e.isIntersecting) continue;
                observer.unobserve(e.target);
                const t = tiles.find((x) => x.li === e.target);
                if (t) queue.push(t);
            }
            pump();
        }, { rootMargin: "300px" });
        tiles.forEach((t) => observer.observe(t.li));
        changed();
    }

    if (opt.reorder) {
        sortable(grid, (from, to) => {
            const [t] = tiles.splice(from, 1);
            tiles.splice(to, 0, t);
            changed();
        });
    }
    if (opt.rotate) {
        bar.appendChild(el("span", null, "Turn every page: "));
        bar.appendChild(btn("⟲ left", "Turn every page left", () => { tiles.forEach((t) => turn(t, -90)); changed(); }));
        bar.appendChild(btn("⟳ right", "Turn every page right", () => { tiles.forEach((t) => turn(t, 90)); changed(); }));
        bar.appendChild(btn("upside down", "Turn every page upside down", () => { tiles.forEach((t) => turn(t, 180)); changed(); }));
    }
    bar.appendChild(btn("Start again", "Back to the pages as they are in the file", () => {
        const input = ctx.inputs[0];
        if (input) build(input);
    }));

    return {
        build,
        clear,
        order: () => tiles.map((t) => ({ p: t.p, r: t.r })),
        count: () => tiles.length,
    };
}
