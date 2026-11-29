// DocTools: the first module of every worker. It tells the page about every request this worker makes, so the
// page's "Where your files went" box also counts what happens inside workers (the page's own PerformanceObserver
// cannot see them). Messages out: { dtnet: [{ url, bytes }] }; the first one is sent at once, even when empty, so the
// page knows the worker started and can revoke the blob: URL it was started from.
// Built on its own (layouts/partials/doctools/app.html) and also bundled at the top of work/worker.js.

const dtSend = (list) => {
    const out = [];
    for (const e of list) if (!/^(blob|data):/.test(e.name)) out.push({ url: e.name, bytes: e.transferSize || 0 });
    self.postMessage({ dtnet: out });
};
try {
    new PerformanceObserver((l) => dtSend(l.getEntries())).observe({ type: "resource", buffered: true });
    dtSend([]);
} catch (e) {
    try { dtSend(performance.getEntriesByType("resource")); } catch (e2) { self.postMessage({ dtnet: [] }); }
}
