// DocTools: the "Where your files went" box. From the moment the first file is chosen, every request is listed: the
// page's own (PerformanceObserver) and every worker's (each worker starts with work/netreport.js and sends
// { dtnet } messages, passed to add()). blob: and data: URLs are not requests and are never listed.
//   makeNet({ box, count, list, counter }) -> { watch(), add(entries), seen() }

import { el, size } from "./ui.js";

const ENGINES = [
    [/\/mupdf-/, "MuPDF, the engine of Compress PDF"],
    [/\/pdfjs-[^/]*\/standard_fonts\/Liberation/, "the Liberation Sans font"],
    [/\/pdfjs-[^/]*\/standard_fonts\//, "pdf.js, a font this PDF uses but does not contain"],
    [/\/pdfjs-[^/]*\/cmaps\//, "pdf.js, a table of the letters this PDF uses"],
    [/\/pdfjs-[^/]*\/wasm\//, "pdf.js, a picture decoder it needs for this PDF"],
    [/\/pdfjs-/, "pdf.js, which reads PDFs"],
    [/\/pdf-lib-fontkit-/, "fontkit, which puts fonts into PDFs"],
    [/\/pdf-lib-/, "pdf-lib, which writes PDFs"],
    [/\/mammoth-/, "mammoth, which reads Word files"],
    [/\/docx-/, "docx, which writes Word files"],
    [/\/fflate-/, "fflate, which makes ZIP files"],
];

export function makeNet({ box, count, list, counter }) {
    let watching = false, seen = 0, unexpected = 0;
    function what(u) {
        let url;
        try { url = new URL(u); } catch (e) { return u; }
        const file = url.pathname.split("/").pop();
        if (url.origin === location.origin) {
            if (url.pathname.indexOf("/engines/") >= 0) {
                for (const [re, name] of ENGINES) if (re.test(url.pathname)) return "this site: " + file + " (" + name + ")";
                return "this site: " + file + " (an engine)";
            }
            if (url.pathname.indexOf("/js/") >= 0) return "this site: " + file + " (this tool's code)";
            return "this site: " + url.pathname;
        }
        if (counter && url.host === counter) return url.host + " (the visit counter: this page's name only)";
        unexpected++;
        return url.host + url.pathname + " (not expected)";
    }
    function show() {
        count.textContent = seen === 0
            ? "Requests since you chose a file: 0."
            : unexpected
                ? "Requests since you chose a file: " + seen + ", listed below. " + unexpected + " went somewhere this tool does not expect."
                : "Requests since you chose a file: " + seen + ", listed below: only downloads from this site, which carry nothing of yours.";
        list.hidden = seen === 0;
    }
    function add(entries) {
        if (!watching) return;
        for (const e of entries) {
            if (/^(blob|data):/.test(e.url)) continue;
            seen++;
            list.appendChild(el("li", null, what(e.url) + (e.bytes ? ", " + size(e.bytes) + " downloaded" : "")));
        }
        show();
    }
    function watch() {
        if (watching) return;
        watching = true;
        box.hidden = false;
        if (window.PerformanceObserver) {
            try {
                new PerformanceObserver((l) => add(l.getEntries().map((e) => ({ url: e.name, bytes: e.transferSize || 0 })))).observe({ type: "resource" });
            } catch (e) { /* an old browser: only the workers' requests are listed */ }
        }
        show();
    }
    return { watch, add, seen: () => seen };
}
