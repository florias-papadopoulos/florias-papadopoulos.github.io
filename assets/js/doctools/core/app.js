// DocTools: the page around the tools (layouts/partials/doctools/app.html). It owns the files, the options box, Run,
// progress, results with Download and "Continue with", Clear, the front page's drop zone and the switching between
// tools inside the same page (so a result can go on to another tool without ever being stored). The API a tool gets
// (ctx) is documented in assets/js/doctools/README.md.
//
// Privacy: files are read with File.arrayBuffer() and stay in this page's memory. Nothing is stored (no
// localStorage, sessionStorage or IndexedDB for files); every blob: URL made for a Download is revoked when its
// result goes away (Clear, another run, another tool).

import { el, size, base, choice, select, field, sortable } from "./ui.js";
import { sniff, kindOf, describe } from "./sniff.js";
import { makeNet } from "./net.js";
import { makeEngines } from "./engines.js";
import { pdfPreview, imagePreview, textPreview } from "./preview.js";

const $ = (id) => document.getElementById(id);
const MIME = { pdf: "application/pdf", zip: "application/zip", text: "text/plain;charset=utf-8", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", jpeg: "image/jpeg", png: "image/png" };
const ERRORS = {
    LOCKED: "is locked with a password. Open it, save a copy without the password, then try again.",
    BROKEN: "could not be read as a PDF: it may be damaged.",
    RESTRICTED: "has restrictions (such as no editing) but no password: the new file is made without them.",
    WORKER: "The engine stopped (often: not enough memory for this file). Try a smaller file, or a computer.",
};

export function startApp(TOOLS) {
    const app = $("dt-app");
    if (!app) return;
    const reg = JSON.parse(app.dataset.registry);
    const meta = {};
    reg.forEach((r) => { meta[r.id] = r; });
    const cfg = JSON.parse(app.dataset.engines);
    const net = makeNet({ box: $("dt-net"), count: $("dt-net-count"), list: $("dt-net-list"), counter: app.dataset.counter });
    const engines = makeEngines(cfg, net);
    const front = { title: app.dataset.title, lede: $("dt-lede").innerHTML, url: app.dataset.home };
    const siteTitle = app.dataset.site;
    const ui = { el, size, base, choice, select, field, sortable };
    const runBtn = $("dt-run"), msg = $("dt-msg"), prog = $("dt-prog"), resBox = $("dt-results"), list = $("dt-inputs");

    let cur = null;          // { id, def, ctx }
    let inputs = [];         // { id, name, size, type, kind, bytes, pages, restricted, unlocked, err, pdf }
    let results = [];        // { name, blob, kind, url, ... }
    let running = false, again = false, nextId = 1, generation = 0;
    const stash = new Map(); // tool id -> its inputs, for the browser's Back button (in memory only)

    /* messages and progress */
    function message(text, err) {
        msg.textContent = "";
        msg.hidden = !text;
        msg.classList.toggle("dt-err", !!err);
        if (text && typeof text === "object") msg.appendChild(text); else if (text) msg.textContent = text;
    }
    function progress(label, done, total) {
        prog.hidden = !label;
        if (!label) return;
        prog.querySelector("span").textContent = label;
        const bar = prog.querySelector("progress");
        if (total) { bar.max = total; bar.value = done; } else bar.removeAttribute("value");
    }
    function errorText(e) {
        const c = e && e.code;
        if (c === "LOCKED" || c === "BROKEN") return (e.file ? e.file : "This PDF") + " " + ERRORS[c];
        if (c === "WORKER") return ERRORS.WORKER;
        if (/memory|allocation|too large|RangeError/i.test(String(e && e.message))) return "Not enough memory for this file in this browser. Try a smaller file, or a computer.";
        return "Something went wrong: " + String((e && e.message) || e) + ".";
    }

    /* reading files */
    async function read(file) {
        const bytes = await file.arrayBuffer();
        const type = sniff(new Uint8Array(bytes));
        return { id: nextId++, name: file.name || "file", size: bytes.byteLength, type, kind: kindOf(type), bytes };
    }

    function accepts(def, kind) { return def.accept.indexOf(kind) >= 0; }
    function toolsFor(kinds, count) {
        return reg.filter((r) => {
            const d = TOOLS[r.id];
            return d && kinds.every((k) => accepts(d, k)) && (count === 1 || d.multi);
        });
    }

    function suggest(prefix, inp) {
        const box = el("span");
        box.appendChild(document.createTextNode(prefix));
        const ts = inp.kind ? toolsFor([inp.kind], 1) : [];
        if (ts.length) {
            box.appendChild(document.createTextNode(" Open it with: "));
            ts.forEach((t, k) => {
                if (k) box.appendChild(document.createTextNode(", "));
                const b = el("button", "dt-link", t.title);
                b.type = "button";
                b.addEventListener("click", () => open(t.id, [inp], true));
                box.appendChild(b);
            });
            box.appendChild(document.createTextNode("."));
        }
        return box;
    }

    async function take(fileList) {
        if (!cur || !fileList.length) return;
        net.watch();
        const def = cur.def, id = cur.id, gen = generation;
        let files = Array.from(fileList);
        if (!def.multi) files = files.slice(0, 1);
        message("");
        for (const f of files) {
            let inp;
            try { inp = await read(f); } catch (e) { message("Your browser could not read " + f.name + ".", true); continue; }
            if (!cur || cur.id !== id || gen !== generation) return;
            if (!inp.kind || !accepts(def, inp.kind)) {
                message(suggest(inp.name + " is " + describe(inp.type) + ": " + def.wrong, inp), true);
                continue;
            }
            if (!def.multi) dropInputs();
            inputs.push(inp);
        }
        inputsChanged();
    }

    function dropInputs() {
        for (const i of inputs) closePdf(i);
        inputs = [];
    }
    function closePdf(i) { if (i.pdf) { i.pdf.then((d) => d.loadingTask.destroy(), () => {}); i.pdf = null; } }

    function pdfOf(inp) {
        if (!inp.pdf) inp.pdf = engines.openPdf(inp.bytes);
        return inp.pdf;
    }

    /* the list of files */
    function renderInputs() {
        list.textContent = "";
        list.hidden = !inputs.length;
        const def = cur.def;
        inputs.forEach((inp, k) => {
            const li = el("li", "dt-file" + (def.order && inputs.length > 1 ? " dt-sortable" : ""));
            const head = el("div", "dt-file-head");
            if (def.order && inputs.length > 1) head.appendChild(el("span", "dt-grip", "☰"));
            head.appendChild(el("span", "dt-name", inp.name));
            const info = [size(inp.size)];
            if (inp.pages) info.push(inp.pages + " page" + (inp.pages === 1 ? "" : "s"));
            if (inp.dims) info.push(inp.dims);
            head.appendChild(el("span", "dt-size", info.join(", ")));
            const btns = el("span", "dt-file-btns");
            if (def.order && inputs.length > 1) {
                btns.appendChild(button("↑", "Move " + inp.name + " up", () => move(k, k - 1), k === 0));
                btns.appendChild(button("↓", "Move " + inp.name + " down", () => move(k, k + 1), k === inputs.length - 1));
            }
            btns.appendChild(button("×", "Remove " + inp.name, () => remove(inp)));
            head.appendChild(btns);
            li.appendChild(head);
            if (inp.err) li.appendChild(el("div", "dt-status dt-err", inp.name + " " + ERRORS[inp.err]));
            else if (def.unlock && (inp.restricted || inp.unlocked)) li.appendChild(el("div", "dt-status", inp.name + " " + ERRORS.RESTRICTED));
            list.appendChild(li);
        });
    }
    function button(text, label, fn, disabled) {
        const b = el("button", "dt-remove", text);
        b.type = "button";
        b.setAttribute("aria-label", label);
        b.title = label;
        b.disabled = !!disabled;
        b.addEventListener("click", fn);
        return b;
    }
    sortable(list, (from, to) => move(from, to));
    function move(from, to) {
        if (to < 0 || to >= inputs.length || from === to) { renderInputs(); return; }
        const [x] = inputs.splice(from, 1);
        inputs.splice(to, 0, x);
        inputsChanged(true);
    }
    function remove(inp) {
        closePdf(inp);
        inputs = inputs.filter((x) => x !== inp);
        inputsChanged();
    }

    // after any change of the files: page counts for the PDF tools, the tool's own view, auto run
    async function inputsChanged(orderOnly) {
        const def = cur.def, id = cur.id;
        renderInputs();
        runBtn.disabled = running || !usable().length;
        if (!orderOnly && def.pages) {
            for (const inp of inputs) {
                if (inp.pages || inp.err || inp.kind !== "pdf") continue;
                try {
                    const d = await pdfOf(inp);
                    inp.pages = d.numPages;
                    // encrypted although it opened without a password: only restrictions (unlockInputs below)
                    const md = await d.getMetadata().catch(() => null);
                    inp.restricted = !!(md && md.info && md.info.EncryptFilterName);
                } catch (e) {
                    inp.err = e && e.name === "PasswordException" ? "LOCKED" : "BROKEN";
                    closePdf(inp);
                }
                if (!cur || cur.id !== id) return;
                renderInputs();
            }
            runBtn.disabled = running || !usable().length;
        }
        if (def.changed) await def.changed(cur.ctx, { orderOnly: !!orderOnly });
        if (def.auto) runSoon();
    }
    const usable = () => inputs.filter((i) => !i.err);

    // the tools that copy pages with pdf-lib (def.unlock) cannot read an encrypted PDF, and a PDF with restrictions
    // but no password to open it is encrypted all the same: MuPDF saves such a file again without the encryption
    // first (engines.unlock). The page keeps the unlocked copy in place of the original, in memory as before.
    async function unlockInputs(def) {
        if (!def.unlock) return;
        for (const inp of usable()) {
            if (!inp.restricted || inp.kind !== "pdf") continue;
            progress("Removing the restrictions of " + inp.name + "...", 0, 0);
            try {
                inp.bytes = await engines.unlock(inp.bytes.slice(0));
            } catch (e) {
                if (e && (e.code === "PASSWORD" || e.code === "BROKEN")) {
                    inp.err = e.code === "PASSWORD" ? "LOCKED" : "BROKEN";
                    closePdf(inp);
                    renderInputs();
                    e.code = inp.err;
                    e.file = inp.name;
                }
                throw e;
            }
            inp.restricted = false;
            inp.unlocked = true;
        }
    }

    /* running */
    function runSoon() { if (running) again = true; else run(); }
    async function run() {
        if (!cur || running) return;
        const def = cur.def, id = cur.id;
        if (!usable().length) { if (!def.auto) message("Choose " + (def.multi ? "files" : "a file") + " first.", true); return; }
        if (def.min && usable().length < def.min) { message(def.minText, true); return; }
        running = true;
        again = false;
        runBtn.disabled = true;
        message("");
        if (!def.auto) clearResults();
        progress("Starting...", 0, 0);
        try {
            await unlockInputs(def);
            if (!cur || cur.id !== id) return;
            const out = await def.run(cur.ctx);
            if (!cur || cur.id !== id) return;
            if (out) showResults(out);
        } catch (e) {
            if (!cur || cur.id !== id || (e && e.code === "STOPPED")) return;
            message(errorText(e), true);
            if (e && e.code === "WORKER") engines.reset();
        } finally {
            running = false;
            progress("");
            if (cur && cur.id === id) runBtn.disabled = !usable().length;
        }
        if (again) runSoon();
    }
    runBtn.addEventListener("click", run);

    /* results */
    function clearResults() {
        for (const r of results) if (r.url) URL.revokeObjectURL(r.url);
        results = [];
        resBox.textContent = "";
        resBox.hidden = true;
    }
    function showResults(out) {
        clearResults();
        results = out;
        resBox.hidden = !out.length;
        out.forEach((r, k) => {
            const li = el("li", "dt-result");
            const head = el("div", "dt-file-head");
            head.appendChild(el("span", "dt-name", r.name));
            if (r.blob) head.appendChild(el("span", "dt-size", size(r.blob.size)));
            li.appendChild(head);
            const row = el("div", "dt-status");
            if (r.note) { const n = el("span", "dt-msg" + (r.ok ? " dt-ok" : "")); if (typeof r.note === "object") n.appendChild(r.note); else n.textContent = r.note; row.appendChild(n); }
            if (r.blob) {
                r.url = URL.createObjectURL(r.blob);
                const a = el("a", "dt-download", "Download");
                a.href = r.url;
                a.download = r.name;
                row.appendChild(a);
            }
            li.appendChild(row);
            if (r.warn) li.appendChild(el("div", "dt-status dt-err", r.warn));
            const next = r.blob ? chain(r) : null;
            if (next) li.appendChild(next);
            if (r.preview) {
                const pv = el("div", "dt-pvs");
                li.appendChild(pv);
                if (k < 3) drawPreview(r.preview, pv);
                else {
                    const b = el("button", "dt-link", "Show a preview");
                    b.type = "button";
                    b.addEventListener("click", () => { b.remove(); drawPreview(r.preview, pv); });
                    pv.appendChild(b);
                }
            }
            resBox.appendChild(li);
        });
    }
    function drawPreview(p, box) {
        const job = p.pdf ? pdfPreview(engines, p.pdf, box, 4) : p.images ? imagePreview(p.images, box, 6) : (textPreview(p.text || "", box), null);
        if (job) job.catch(() => { box.appendChild(el("span", "dt-pv-more", "No preview in this browser.")); });
    }

    // "Continue with": the result goes on to another tool in this page (memory only)
    function chain(r) {
        const items = r.items || [{ name: r.name, blob: r.blob, type: r.type || r.kind }];
        const kinds = Array.from(new Set(items.map((i) => kindOf(i.type))));
        if (kinds.some((k) => !k)) return null;
        const ts = toolsFor(kinds, items.length).filter((t) => t.id !== cur.id);
        if (!ts.length) return null;
        const p = el("p", "dt-next");
        p.appendChild(document.createTextNode("Continue with: "));
        ts.forEach((t, k) => {
            if (k) p.appendChild(document.createTextNode(" · "));
            const b = el("button", "dt-link", t.title);
            b.type = "button";
            b.addEventListener("click", async () => {
                const files = [];
                for (const it of items) {
                    const bytes = await it.blob.arrayBuffer();
                    files.push({ id: nextId++, name: it.name, size: bytes.byteLength, type: it.type, kind: kindOf(it.type), bytes });
                }
                open(t.id, files, true);
                window.scrollTo(0, 0);
            });
            p.appendChild(b);
        });
        return p;
    }

    /* switching tools */
    function leave() {
        generation++;
        if (cur) {
            if (cur.def.leave) cur.def.leave(cur.ctx);
            for (const i of inputs) closePdf(i);
            stash.set(cur.id, inputs);
        }
        if (running) engines.reset();
        running = false; again = false;
        inputs = [];
        clearResults();
        message("");
        progress("");
        $("dt-opts").textContent = "";
        $("dt-view").textContent = "";
    }

    function about(id) {
        const t = $("dt-about-" + (id || "front"));
        const box = $("dt-about-body");
        box.textContent = "";
        if (t) box.appendChild(t.content.cloneNode(true));
    }

    async function open(id, files, push) {
        const carried = files ? files.slice() : null;
        leave();
        if (push) history.pushState({ dt: id || "" }, "", id ? meta[id].url : front.url);
        if (!id) {
            cur = null;
            $("dt-front").hidden = false;
            $("dt-ui").hidden = true;
            $("dt-crumbs").hidden = true;
            $("dt-title").textContent = front.title;
            $("dt-lede").innerHTML = front.lede;
            document.title = front.title + " | " + siteTitle;
            about("");
            frontReset();
            return;
        }
        let def = TOOLS[id];
        if (def.load) def = TOOLS[id] = Object.assign({}, def, (await import(engines.abs(cfg.compress))).default, { load: null });
        const m = meta[id];
        $("dt-front").hidden = true;
        $("dt-ui").hidden = false;
        $("dt-crumbs").hidden = false;
        $("dt-title").textContent = m.title;
        $("dt-lede").textContent = m.short + " Your file stays on your device.";
        document.title = m.title + " | " + siteTitle;
        const lim = $("dt-limits");
        lim.hidden = !m.limits;
        lim.textContent = m.limits || "";
        about(id);
        const input = $("dt-file");
        input.accept = def.types;
        input.multiple = !!def.multi;
        $("dt-drop-title").textContent = def.drop;
        $("dt-drop-hint").textContent = def.multi ? "or drop them here" : "or drop it here";
        runBtn.textContent = def.runLabel || "Run";
        runBtn.hidden = !!def.auto;
        const ctx = {
            ui, engines, id,
            get inputs() { return usable(); },
            opts: $("dt-opts"), view: $("dt-view"), state: {},
            progress, message,
            pdf: pdfOf,
            mime: (k) => MIME[k] || "application/octet-stream",
            rerun: () => { if (def.auto) runSoon(); },
            refresh: renderInputs,
            show: showResults,
            stale: () => clearResults(),
        };
        cur = { id, def, ctx };
        if (def.setup) def.setup(ctx);
        inputs = carried || stash.get(id) || [];
        stash.delete(id);
        if (inputs.length) net.watch();
        inputsChanged();
    }

    /* the front page: one drop zone that recognises the file */
    const fmatch = $("dt-fmatch");
    let frontFiles = [];
    function frontReset() { frontFiles = []; fmatch.textContent = ""; fmatch.hidden = true; }
    async function frontTake(fileList) {
        net.watch();
        frontFiles = [];
        for (const f of Array.from(fileList)) {
            try { frontFiles.push(await read(f)); } catch (e) { /* unreadable: left out */ }
        }
        fmatch.textContent = "";
        fmatch.hidden = false;
        const ul = el("ul", "dt-fseen");
        for (const f of frontFiles) ul.appendChild(el("li", null, f.name + ": " + describe(f.type) + ", " + size(f.size) + "."));
        fmatch.appendChild(ul);
        const kinds = Array.from(new Set(frontFiles.map((f) => f.kind)));
        const ts = kinds.every(Boolean) ? toolsFor(kinds, frontFiles.length) : [];
        const groups = ts.length ? [{ files: frontFiles, tools: ts }] : kinds.filter(Boolean).map((k) => {
            const fs = frontFiles.filter((f) => f.kind === k);
            return { files: fs, tools: toolsFor([k], fs.length), kind: k };
        });
        if (!groups.length || groups.every((g) => !g.tools.length)) {
            fmatch.appendChild(el("p", "dt-err", "DocTools has no tool for " + (frontFiles.length === 1 ? "this file" : "these files") + " yet. It works with PDFs, pictures (JPEG, PNG, WebP, GIF), Word documents (.docx) and text files."));
            return;
        }
        for (const g of groups) {
            const p = el("p", "dt-ftools");
            p.appendChild(el("b", null, g.kind && groups.length > 1 ? "For the " + g.files.length + " " + g.kind + " file" + (g.files.length === 1 ? "" : "s") + ": " : "What do you want to do? "));
            const row = el("span", "dt-fbtns");
            for (const t of g.tools) {
                const b = el("button", "dt-fbtn", t.title);
                b.type = "button";
                b.addEventListener("click", () => open(t.id, g.files, true));
                row.appendChild(b);
            }
            p.appendChild(row);
            fmatch.appendChild(p);
        }
    }

    /* drop zones, Clear, Back */
    function zone(drop, input, handle) {
        input.addEventListener("change", () => { handle(input.files); input.value = ""; });
        ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("dt-over"); }));
        ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, () => drop.classList.remove("dt-over")));
        drop.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) handle(e.dataTransfer.files); });
    }
    zone($("dt-drop"), $("dt-file"), take);
    zone($("dt-fdrop"), $("dt-ffile"), frontTake);
    // a file dropped next to a box must not make the browser leave the page to show it
    window.addEventListener("dragover", (e) => e.preventDefault());
    window.addEventListener("drop", (e) => e.preventDefault());

    $("dt-clear").addEventListener("click", () => {
        stash.clear();
        const id = cur && cur.id;
        if (cur && cur.def.leave) cur.def.leave(cur.ctx);
        dropInputs();
        clearResults();
        message("");
        engines.reset();
        if (id) { cur.ctx.state = {}; if (cur.def.setup) { $("dt-opts").textContent = ""; $("dt-view").textContent = ""; cur.def.setup(cur.ctx); } inputsChanged(); }
        message("Cleared: the files and results are gone from this page.");
    });

    // the list of tools and the breadcrumb switch inside the page (a click with a modifier opens a new tab as usual)
    app.addEventListener("click", (e) => {
        const a = e.target.closest("a[data-dt], #dt-crumbs a");
        if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
        e.preventDefault();
        open(a.dataset.dt || "", null, true);
        window.scrollTo(0, 0);
    });

    window.addEventListener("popstate", (e) => {
        const id = e.state && typeof e.state.dt === "string" ? e.state.dt : idFromPath();
        open(id, null, false);
    });
    function idFromPath() {
        const r = reg.find((x) => location.pathname === x.url || location.pathname === x.url + "index.html");
        return r ? r.id : "";
    }

    const first = app.dataset.tool || "";
    history.replaceState({ dt: first }, "");
    open(first, null, false);
}
