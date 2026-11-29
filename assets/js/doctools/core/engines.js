// DocTools: loading the engines, each only when a tool first needs it, all from this site (static/engines/).
//   makeEngines(cfg, net) -> {
//     pdfjs()        -> the pdf.js module, its worker started from a blob: URL (README.md, privacy rules)
//     openPdf(bytes, more) -> a pdf.js document (more: extra getDocument options) (a copy of the bytes is handed over; free it with doc.loadingTask.destroy())
//     work(op, args, transfer, onProgress) -> the PDF worker's answer (work/worker.js)
//     blobWorker(urls) -> a module Worker whose only lines import the given URLs (netreport first)
//     fflate(), docx() -> their modules; mammoth() -> the mammoth object (a classic script)
//     zip(files) -> Blob of a ZIP ([{ name, data: Uint8Array }], stored without compression: pictures and PDFs
//                   are compressed already)
//     reset()        -> stops the workers (after an engine failure; they start again when needed)
//   }
// cfg (from the page's data-engines): { pdflib, fontkit, pdfjs (folder), mammoth, docx, fflate, mupdf, work,
//   netreport, compress (the Compress PDF tool's module), compressWorker }

export function makeEngines(cfg, net) {
    const abs = (u) => new URL(u, location.href).href;
    const once = {};
    const lazy = (key, f) => () => (once[key] || (once[key] = f().catch((e) => { delete once[key]; throw e; })));

    function blobWorker(urls) {
        const src = urls.map((u) => "import " + JSON.stringify(abs(u)) + ";").join("\n");
        const blobUrl = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
        const w = new Worker(blobUrl, { type: "module" });
        let revoked = false;
        const revoke = () => { if (!revoked) { revoked = true; URL.revokeObjectURL(blobUrl); } };
        w.addEventListener("message", (e) => { revoke(); if (e.data && e.data.dtnet) net.add(e.data.dtnet); });
        w.addEventListener("error", revoke);
        return w;
    }

    let pdfjsWorker = null;
    const pdfjs = lazy("pdfjs", async () => {
        const lib = await import(abs(cfg.pdfjs + "pdf.min.mjs"));
        pdfjsWorker = blobWorker([cfg.netreport, cfg.pdfjs + "pdf.worker.min.mjs"]);
        lib.GlobalWorkerOptions.workerPort = pdfjsWorker;
        return lib;
    });

    async function openPdf(bytes, more) {
        const lib = await pdfjs();
        return lib.getDocument(Object.assign({
            data: new Uint8Array(bytes.slice(0)),
            cMapUrl: abs(cfg.pdfjs + "cmaps/"),
            standardFontDataUrl: abs(cfg.pdfjs + "standard_fonts/"),
            wasmUrl: abs(cfg.pdfjs + "wasm/"),
            iccUrl: abs(cfg.pdfjs + "iccs/"),
            isEvalSupported: false,
            enableXfa: false,
            disableWorkerRendering: true,
            verbosity: 0,
        }, more)).promise;
    }

    // the PDF worker (work/worker.js)
    let worker = null, seq = 0;
    const pending = new Map();
    const eng = { pdflib: abs(cfg.pdflib), fontkit: abs(cfg.fontkit), fonts: abs(cfg.pdfjs + "standard_fonts/") };
    function startWork() {
        worker = blobWorker([cfg.work]);
        worker.addEventListener("message", (e) => {
            const m = e.data;
            const p = m && pending.get(m.id);
            if (!p) return;
            if (m.progress) { if (p.onProgress) p.onProgress(...m.progress); return; }
            pending.delete(m.id);
            if (m.ok) p.resolve(m.out);
            else p.reject(Object.assign(new Error(m.err), { code: m.code, file: m.file }));
        });
        worker.addEventListener("error", () => {
            for (const p of pending.values()) p.reject(Object.assign(new Error("WORKER"), { code: "WORKER" }));
            pending.clear();
            worker = null;
        });
    }
    function work(op, args, transfer, onProgress) {
        if (!worker) startWork();
        const id = ++seq;
        return new Promise((resolve, reject) => {
            pending.set(id, { resolve, reject, onProgress });
            worker.postMessage({ id, op, args, eng }, transfer || []);
        });
    }

    const fflate = lazy("fflate", () => import(abs(cfg.fflate)));
    const docx = lazy("docx", () => import(abs(cfg.docx)));
    const mammoth = lazy("mammoth", () => new Promise((resolve, reject) => {
        if (window.mammoth) { resolve(window.mammoth); return; }
        const s = document.createElement("script");
        s.src = abs(cfg.mammoth);
        s.onload = () => (window.mammoth ? resolve(window.mammoth) : reject(new Error("mammoth did not load")));
        s.onerror = () => reject(new Error("mammoth did not load"));
        document.head.appendChild(s);
    }));

    async function zip(files) {
        const { zipSync } = await fflate();
        const used = new Set(), entries = {};
        for (const f of files) {
            let name = f.name, k = 2;
            while (used.has(name)) name = f.name.replace(/(\.[^.]+)?$/, "-" + k++ + "$1");
            used.add(name);
            entries[name] = [f.data, { level: 0 }];
        }
        return new Blob([zipSync(entries)], { type: "application/zip" });
    }

    function reset() {
        if (worker) worker.terminate();
        worker = null;
        for (const p of pending.values()) p.reject(Object.assign(new Error("STOPPED"), { code: "STOPPED" }));
        pending.clear();
    }

    return { pdfjs, openPdf, work, blobWorker, fflate, docx, mammoth, zip, reset, cfg, abs };
}
