/*! DocTools, Compress PDF (c) 2026 Florias Papadopoulos. GNU AGPL 3 or later. Uses MuPDF (c) Artifex Software, AGPL 3. Source: https://github.com/florias-papadopoulos/florias-papadopoulos.github.io/tree/master/assets/js/doctools */
// DocTools tool: Compress PDF. Every chosen PDF is compressed by MuPDF in its own Web Worker (worker.js +
// compress.js, joined by layouts/partials/doctools/app.html), at the level chosen; a new level compresses the same
// files again from their originals, a result already made for a file and level is reused.
//
// Copyright (C) 2026 Florias Papadopoulos. This file drives MuPDF, so it is licensed under the GNU Affero General
// Public License 3 or later (LICENSE.md), like compress.js and worker.js. It is built on its own and loaded by the
// DocTools page only for this tool; it uses nothing of the page but the ctx object it is handed (README.md).

const LEVELS = [
    { value: "lossless", label: "Lossless", hint: "Nothing you can see changes." },
    { value: "recommended", label: "Recommended", hint: "Pictures at 150 dpi: sharp on screen and in print." },
    { value: "strong", label: "Strong", hint: "Pictures at 96 dpi: the smallest file, fine on screen." },
];
const PHASES = { measure: "Measuring the pictures on each page", images: "Shrinking the pictures", save: "Writing the new PDF" };
const ERRORS = {
    PASSWORD: "is locked with a password. Open it, save a copy without the password, then try again.",
    WORKER: "The PDF engine could not start in this browser.",
};

let worker = null, ready = null, engineLoaded = false, seq = 0;
const waiting = new Map();

function start(ctx) {
    worker = ctx.engines.blobWorker([ctx.engines.cfg.netreport, ctx.engines.cfg.compressWorker]);
    ready = new Promise((resolve, reject) => {
        worker.addEventListener("message", (e) => {
            const m = e.data;
            if (!m || m.dtnet) return;
            if (m.ready) { resolve(); return; }
            const w = waiting.get(m.id);
            if (!w) return;
            if (m.progress) { w.progress(m.progress); return; }
            waiting.delete(m.id);
            if (m.ok) w.resolve(m); else w.reject(Object.assign(new Error(m.err), { code: m.err }));
        });
        worker.addEventListener("error", () => { reject(new Error("WORKER")); stop(); });
    });
    return ready;
}

function stop() {
    if (worker) worker.terminate();
    for (const w of waiting.values()) w.reject(Object.assign(new Error("STOPPED"), { code: "STOPPED" }));
    waiting.clear();
    worker = null; ready = null; engineLoaded = false;
}

async function compressOne(ctx, inp, level, onProgress) {
    await (ready || start(ctx));
    const id = ++seq;
    const copy = inp.bytes.slice(0); // the original stays here, for another level
    return new Promise((resolve, reject) => {
        waiting.set(id, { resolve, reject, progress: onProgress });
        worker.postMessage({ id, op: "compress", engine: ctx.engines.abs(ctx.engines.cfg.mupdf), bytes: copy, level }, [copy]);
    });
}

export default {
    accept: ["pdf"], types: ".pdf,application/pdf", multi: true, auto: true,
    drop: "Choose PDF files", wrong: "Compress PDF takes PDF files.",
    setup(ctx) {
        const s = ctx.state;
        s.done = new Map(); // input id + level -> result
        const fs = ctx.ui.el("fieldset", "dt-levels");
        fs.appendChild(ctx.ui.el("legend", null, "How small?"));
        for (const lv of LEVELS) {
            const lab = ctx.ui.el("label", "dt-level");
            const r = ctx.ui.el("input");
            r.type = "radio"; r.name = "dt-level"; r.value = lv.value; r.checked = lv.value === "recommended";
            r.addEventListener("change", () => ctx.rerun());
            lab.appendChild(r);
            lab.appendChild(ctx.ui.el("b", null, lv.label));
            lab.appendChild(ctx.ui.el("span", null, lv.hint));
            fs.appendChild(lab);
        }
        ctx.opts.appendChild(fs);
        s.level = () => { const c = fs.querySelector("input:checked"); return c ? c.value : "recommended"; };
    },
    leave() { stop(); },
    async run(ctx) {
        const s = ctx.state, level = s.level(), ins = ctx.inputs, out = [];
        for (let k = 0; k < ins.length; k++) {
            const inp = ins[k];
            const key = inp.id + ":" + level;
            if (!s.done.has(key)) {
                const who = ins.length > 1 ? inp.name + ": " : "";
                ctx.progress(who + (engineLoaded ? "Starting..." : "Loading the PDF engine (about 5 MB, only the first time)..."), 0, 0);
                try {
                    const m = await compressOne(ctx, inp, level, (p) => {
                        const label = PHASES[p[0]] || "Working";
                        ctx.progress(who + label + (p[0] === "save" ? "..." : " (" + p[1] + " of " + p[2] + ")..."), p[0] === "save" ? 0 : p[1], p[0] === "save" ? 0 : p[2]);
                    });
                    engineLoaded = true;
                    s.done.set(key, { bytes: m.out, st: m.st });
                } catch (e) {
                    if (e.code === "STOPPED") throw e;
                    const err = e.code || e.message;
                    s.done.set(key, { err });
                    if (err !== "PASSWORD") stop(); // after any engine failure, a fresh engine for the next file
                }
            }
            if (ctx.state !== s || s.level() !== level) return null; // the level changed meanwhile: run again
            out.push(result(ctx, inp, s.done.get(key)));
        }
        return out;
    },
};

function result(ctx, inp, d) {
    const { el, size, base } = ctx.ui;
    if (d.err) {
        const msg = ERRORS[d.err] ? (d.err === "WORKER" ? ERRORS.WORKER : inp.name + " " + ERRORS[d.err])
            : /memory|malloc/i.test(d.err) ? "This file is too big for the memory your browser gives a page. Try it on a computer, or split it first."
                : "MuPDF could not compress this PDF (" + d.err + ").";
        return { name: inp.name, note: msg, warn: null, err: true };
    }
    const n = d.bytes.byteLength;
    if (n >= inp.size * 0.98) {
        return { name: inp.name, note: "Already compact: at this level the result would not be smaller (" + size(n) + "). Try a stronger level, or keep your file as it is." };
    }
    const note = el("span");
    note.appendChild(document.createTextNode(size(inp.size) + " → "));
    note.appendChild(el("b", null, size(n)));
    note.appendChild(document.createTextNode(", " + Math.round(100 * (1 - n / inp.size)) + "% smaller"));
    return {
        name: base(inp.name) + "-compressed.pdf", blob: new Blob([d.bytes], { type: "application/pdf" }), kind: "pdf", type: "pdf",
        note, ok: true, preview: { pdf: d.bytes },
        warn: d.st && d.st.signed ? "This PDF is digitally signed. The smaller copy is no longer signed: keep the original wherever the signature matters." : null,
    };
}
