/* Part 10: Then and now. A second map on top of the first, clipped at a draggable line and following every move of
   the first: swisstopo's "Journey through time" (ch.swisstopo.zeitreihen), one national map for every year from 1844
   to 2021. */
let bReady = false, bYear = null;   /* the second map's style is ready; the year it shows */
let baseBeforeTime = null;          /* the picture shown before Then and now, given back afterwards */
/* The old maps end at the border with blank or paper-white tiles. Each tile is cut along the Swiss border (this
   site's border.json; its rings filled even-odd, so the enclaves Büsingen and Campione stay out), and around the
   country the aerial photo shows instead, faded, with the border drawn on top. Without the border file the tiles
   stay whole. */
let borderRings = null, borderAsk = null;
function oldProtocol() {
    borderAsk = fetch(app.dataset.border, { credentials: 'omit' }).then((r) => r.ok ? r.json() : null).then((j) => {
        const g = j && (j.geometry || j);
        if (g && g.type === 'MultiLineString' && Array.isArray(g.coordinates)) borderRings = g.coordinates.filter((r) => Array.isArray(r) && r.length > 3);
    }).catch(() => { /* tiles stay whole */ });
    ml.addProtocol('chold', async ({ url }, abort) => {
        const m = /^chold:\/\/(\d{4})\/(\d{1,2})\/(\d{1,7})\/(\d{1,7})$/.exec(url);
        if (!m) throw new Error('url');
        const z = +m[2], x = +m[3], y = +m[4];
        const res = await fetch(WMTS + 'ch.swisstopo.zeitreihen/default/' + m[1] + '1231/3857/' + z + '/' + x + '/' + y + '.png',
                                { credentials: 'omit', referrerPolicy: 'no-referrer', signal: abort && abort.signal });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const bmp = await createImageBitmap(await res.blob());
        await borderAsk;
        // without the border, or in a browser without OffscreenCanvas: the whole tile
        if (!borderRings || typeof OffscreenCanvas === 'undefined') return { data: bmp };
        const c = new OffscreenCanvas(256, 256), g = c.getContext('2d'), n = 2 ** z;
        try { g.drawImage(bmp, 0, 0, 256, 256); } finally { bmp.close(); }
        // keep only what lies inside Switzerland
        g.globalCompositeOperation = 'destination-in';
        g.beginPath();
        borderRings.forEach((ring) => ring.forEach(([lon, lat], k) => {
            const px = ((lon + 180) / 360 * n - x) * 256, py = (mercY(lat) * n - y) * 256;
            if (k) g.lineTo(px, py); else g.moveTo(px, py);
        }));
        g.fill('evenodd');
        return { data: c.transferToImageBitmap() };
    });
}
function ensureB() {
    if (mapB) return mapB;
    bYear = year;
    $('ch-map-b').hidden = false;
    oldProtocol();
    mapB = new ml.Map({
        container: 'ch-map-b', interactive: false, attributionControl: false, maxPitch: 80,
        pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        fadeDuration: 0,
        style: { version: 8, sources: { b: oldSource(year), around: rasterSource('aerial'), border: { type: 'geojson', data: app.dataset.border } },
                 layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#e9edf1' } },
                          // around the country: today's aerial photo, paler and greyer than on the left
                          { id: 'around', type: 'raster', source: 'around', paint: { 'raster-saturation': -0.45, 'raster-brightness-min': 0.18, 'raster-opacity': 0.85, 'raster-fade-duration': 0 } },
                          { id: 'b', type: 'raster', source: 'b', paint: { 'raster-fade-duration': 0 } },
                          { id: 'b-border', type: 'line', source: 'border', layout: { 'line-join': 'round' },
                            paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 1.6, 12, 3.2] } }] },
        center: mapA.getCenter(), zoom: mapA.getZoom(), bearing: mapA.getBearing(), pitch: mapA.getPitch()
    });
    // the style is ready once (its tiles may still be loading): sources can be swapped from then on
    mapB.once('load', () => { bReady = true; if (bYear !== year) setB(oldSource(year)); });
    return mapB;
}
function syncB() {
    if (!mapB || !compare) return;
    mapB.jumpTo({ center: mapA.getCenter(), zoom: mapA.getZoom(), bearing: mapA.getBearing(), pitch: mapA.getPitch() });
    // draw it in this same frame: otherwise the old map trails the new one by a frame or more while zooming
    if (mapB.redraw) mapB.redraw();
}
/* the old map of the current year; before the second map's style is ready, the load handler above catches up */
function setB(src) {
    if (!bReady || bYear === year) return;
    bYear = year;
    if (mapB.getLayer('b')) mapB.removeLayer('b');
    if (mapB.getSource('b')) mapB.removeSource('b');
    mapB.addSource('b', src);
    mapB.addLayer({ id: 'b', type: 'raster', source: 'b', paint: { 'raster-fade-duration': 0 } }, 'b-border');
}
function clip() {
    const w = $('ch-stage').clientWidth, x = Math.round(w * split);
    $('ch-map-b').style.clipPath = 'inset(0 0 0 ' + x + 'px)';
    $('ch-divider').style.left = x + 'px';
    // the two names sit either side of the line, just below its handle
    $('ch-label-a').style.right = (w - x + 14) + 'px';
    $('ch-label-b').style.left = (x + 14) + 'px';
}
function setCompare(next) {
    compare = compare === next ? null : next;
    if (compare) only('time');
    $('ch-time').setAttribute('aria-pressed', String(compare === 'time'));
    $('ch-years').hidden = compare !== 'time';
    const on = !!compare;
    $('ch-divider').hidden = !on;
    $('ch-label-a').hidden = !on;
    $('ch-label-b').hidden = !on;
    lockLayers(on);
    // the old map is set against today's aerial photo only; the picture chosen before comes back afterwards
    if (on && baseBeforeTime === null) { baseBeforeTime = base; setBase('aerial'); }
    if (!on && baseBeforeTime !== null) { const b = baseBeforeTime; baseBeforeTime = null; setBase(b); }
    tools();
    if (!on) { $('ch-map-b').hidden = true; return; }
    ensureB();
    $('ch-map-b').hidden = false;
    setB(oldSource(year));
    labels();
    clip();
    mapB.resize();
    syncB();
}
function labels() {
    $('ch-label-a').textContent = 'Today';
    $('ch-label-b').textContent = String(year);
}
function setYear(y) {
    year = clamp(Math.round(y), FIRST_YEAR, LAST_YEAR);
    $('ch-year').value = year;
    $('ch-year-out').textContent = year;
    labels();
    if (compare === 'time') setB(oldSource(year));
}
modes.time = { on: () => compare === 'time', off: () => setCompare('time') };

function wireCompare() {
    $('ch-time').addEventListener('click', () => setCompare('time'));
    const range = $('ch-year'), out = $('ch-year-out');
    range.min = FIRST_YEAR; range.max = LAST_YEAR; range.value = year; out.textContent = year;
    let t = null;
    range.addEventListener('input', () => {
        year = +range.value; out.textContent = year; labels();
        clearTimeout(t);
        t = setTimeout(() => { if (compare === 'time') setB(oldSource(year)); }, 250);
    });
    // the divider: drag with mouse, finger or pen; arrow keys on the handle
    const stage = $('ch-stage'), handle = $('ch-handle');
    let drag = false;
    const moveTo = (clientX) => {
        const r = stage.getBoundingClientRect();
        split = clamp((clientX - r.left) / r.width, 0.05, 0.95);
        clip();
    };
    handle.addEventListener('pointerdown', (e) => { drag = true; handle.setPointerCapture(e.pointerId); e.preventDefault(); });
    handle.addEventListener('pointermove', (e) => { if (drag) moveTo(e.clientX); });
    handle.addEventListener('pointerup', () => { drag = false; });
    handle.addEventListener('pointercancel', () => { drag = false; });
    handle.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            split = clamp(split + (e.key === 'ArrowLeft' ? -0.05 : 0.05), 0.05, 0.95); clip(); e.preventDefault();
        }
    });
    addEventListener('resize', () => { if (compare) clip(); });
}
