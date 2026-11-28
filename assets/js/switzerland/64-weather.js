/* Part 64: the Weather sheet's maps that cover the whole country (the stations and the snow cover are in part 60).
   - Temperature and cloud cover now: MeteoSwiss's forecast model ICON-CH1 for the current quarter hour, through
     Open-Meteo (free for non-commercial use, CC BY 4.0). The page asks for a grid of points about 20 km apart (about
     200 points, which Open-Meteo counts as 200 calls; kept for 15 minutes in this tab) and smooths between them, so
     valleys and summits in between are averaged. A model estimate, not a measurement; the sheet says so. */
/* ---------- temperature and cloud cover now (model) ---------- */
const FIELD_BOX = [5.85, 45.75, 10.65, 47.85], FIELD_STEP = 0.25;
let field = null, fieldLoading = null, fieldAt = 0;
function fieldGrid() {
    const lats = [], lons = [];
    const nx = Math.round((FIELD_BOX[2] - FIELD_BOX[0]) / FIELD_STEP) + 1, ny = Math.round((FIELD_BOX[3] - FIELD_BOX[1]) / FIELD_STEP) + 1;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { lats.push((FIELD_BOX[1] + j * FIELD_STEP).toFixed(3)); lons.push((FIELD_BOX[0] + i * FIELD_STEP).toFixed(3)); }
    return { nx, ny, lats, lons };
}
const FIELD_KEY = 'ch-field-v1';
async function loadField() {
    if (field && Date.now() - fieldAt < 900000) return field;
    if (field) { field = null; fieldLoading = null; }
    if (!fieldLoading) fieldLoading = (async () => {
        const g = fieldGrid();
        // kept 15 minutes in this tab, so turning the map on again does not ask Open-Meteo again
        try {
            const c = JSON.parse(sessionStorage.getItem(FIELD_KEY) || 'null');
            if (c && Date.now() - c.at < 900000 && c.t.length === g.nx * g.ny) {
                field = { ...g, t: Float32Array.from(c.t), c: Float32Array.from(c.c), time: c.time }; fieldAt = c.at;
                return field;
            }
        } catch (e) { /* no storage */ }
        const body = new URLSearchParams({ latitude: g.lats.join(','), longitude: g.lons.join(','), current: 'temperature_2m,cloud_cover', models: 'meteoswiss_icon_ch1' });
        const res = await fetch('https://api.open-meteo.com/v1/forecast', { method: 'POST', body, credentials: 'omit', referrerPolicy: 'no-referrer' });
        if (res.status === 429) throw new Error('busy');
        if (!res.ok) throw new Error(res.status);
        const d = await res.json();
        if (!Array.isArray(d) || d.length !== g.nx * g.ny) throw new Error('shape');
        const t = new Float32Array(d.length), c = new Float32Array(d.length);
        d.forEach((p, k) => { const cur = (p && p.current) || {}; t[k] = Number(cur.temperature_2m); c[k] = Number(cur.cloud_cover); });
        field = { ...g, t, c, time: d[0] && d[0].current && d[0].current.time };
        fieldAt = Date.now();
        try { sessionStorage.setItem(FIELD_KEY, JSON.stringify({ at: fieldAt, t: Array.from(t), c: Array.from(c), time: field.time })); } catch (e) { /* no storage */ }
        return field;
    })().catch((e) => { fieldLoading = null; throw e; });
    return fieldLoading;
}
const TEMP_RAMP = [[-20, [49, 54, 149]], [-10, [69, 117, 180]], [-5, [116, 173, 209]], [0, [224, 243, 248]], [5, [254, 224, 144]],
                   [10, [253, 174, 97]], [20, [244, 109, 67]], [30, [215, 48, 39]], [35, [165, 0, 38]]];
function ramp(stops, v) {
    if (v <= stops[0][0]) return stops[0][1];
    for (let k = 1; k < stops.length; k++) {
        if (v <= stops[k][0]) {
            const [a, ca] = stops[k - 1], [b, cb] = stops[k], f = (v - a) / (b - a);
            return [0, 1, 2].map((q) => Math.round(ca[q] + (cb[q] - ca[q]) * f));
        }
    }
    return stops[stops.length - 1][1];
}
/* a smooth picture of one variable: bilinear between the grid points, in Web Mercator */
function fieldPicture(kind) {
    const f = field, W = 480, [w, s, e, n] = FIELD_BOX, yN = mercY(n), yS = mercY(s);
    const H = Math.round(W * (yS - yN) / ((e - w) / 360));
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d'), img = ctx.createImageData(W, H), d = img.data, vals = kind === 'temp' ? f.t : f.c;
    for (let j = 0; j < H; j++) {
        const lat = latOfY(yN + (j + 0.5) / H * (yS - yN)), gy = (lat - s) / FIELD_STEP;
        const y0 = clamp(Math.floor(gy), 0, f.ny - 2), fy = clamp(gy - y0, 0, 1);
        for (let i = 0; i < W; i++) {
            const gx = (i + 0.5) / W * (f.nx - 1), x0 = clamp(Math.floor(gx), 0, f.nx - 2), fx = clamp(gx - x0, 0, 1);
            const a = vals[y0 * f.nx + x0], b = vals[y0 * f.nx + x0 + 1], cc = vals[(y0 + 1) * f.nx + x0], dd = vals[(y0 + 1) * f.nx + x0 + 1];
            const v = (a * (1 - fx) + b * fx) * (1 - fy) + (cc * (1 - fx) + dd * fx) * fy;
            if (!isFinite(v)) continue;
            const k = (j * W + i) * 4;
            if (kind === 'temp') { const rgb = ramp(TEMP_RAMP, v); d[k] = rgb[0]; d[k + 1] = rgb[1]; d[k + 2] = rgb[2]; d[k + 3] = 150; }
            else { d[k] = 90; d[k + 1] = 100; d[k + 2] = 115; d[k + 3] = Math.round(clamp(v, 0, 100) * 2); }
        }
    }
    ctx.putImageData(img, 0, 0);
    return new Promise((ok) => c.toBlob((bl) => ok(URL.createObjectURL(bl)), 'image/png'));
}
async function fieldOn(kind) {
    const state = $('ch-' + kind + '-state');
    state.textContent = 'Loading…';
    try {
        const f = await loadField();
        const id = 'field-' + kind;
        if (fieldDrawn[kind] !== f) {
            const url = await fieldPicture(kind), [w, s, e, n] = FIELD_BOX;
            fieldDrawn[kind] = f;
            // checked again after the wait: a quick off and on must not add the map twice
            if (mapA.getSource(id)) { mapA.getSource(id).updateImage({ url, coordinates: [[w, n], [e, n], [e, s], [w, s]] }); return fieldNote(state); }
            mapA.addSource(id, { type: 'image', url, coordinates: [[w, n], [e, n], [e, s], [w, s]] });
            mapA.addLayer({ id, type: 'raster', source: id, layout: { visibility: layerOn[kind] ? 'visible' : 'none' },
                            paint: { 'raster-opacity': kind === 'temp' ? 0.75 : 0.9, 'raster-fade-duration': 0 } }, 'avalanche');
        }
        fieldNote(state);
    } catch (e) {
        state.textContent = e && e.message === 'busy' ? 'Open-Meteo is busy for this connection: try again in a minute.' : 'Could not be loaded right now.';
    }
}
const fieldDrawn = {};
function fieldNote(state) {
    const at = field && field.time ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit' }).format(new Date(field.time + 'Z')) : '';
    state.textContent = 'MeteoSwiss model ICON-CH1 via Open-Meteo, for ' + at + ', points about 20 km apart. An estimate from the model, not a measurement.';
}
function wireWeather() {
    const btn = $('ch-weather-btn'), panel = $('ch-weather');
    btn.addEventListener('click', () => sheet('ch-weather', panel.hidden));
    $('ch-weather-close').addEventListener('click', () => { sheet('ch-weather', false); btn.focus(); });
}
