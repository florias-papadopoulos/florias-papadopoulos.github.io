/* Part 40: what a tap on the map shows. A tool that takes the map's taps (the profile) comes first; then a summit,
   a weather station, an avalanche region (when that layer is on), and last the canton under the tap (only from afar). */
/* fit: the card as wide as its words (a canton's), not the usual fixed width */
function card(build, fit) {
    const body = $('ch-card-body');
    body.textContent = '';
    if (!tripBuilding) clearTrip();   // a train's line belongs to its own card
    cardKey = nextKey; nextKey = '';
    build(body);
    $('ch-card').classList.toggle('ch-card-fit', !!fit);
    $('ch-card').hidden = false;
}
/* a second tap on the same summit, cave, airport, station or region closes its card (as a canton lets go) */
const CANTON_TAP_ZOOM = 10;
let cardKey = '', nextKey = '';   /* the card shown now; the one the tap being handled is about to open */
function again(key) {
    if (!$('ch-card').hidden && cardKey === key) { closeCard(); return true; }
    nextKey = key;
    queueMicrotask(() => { nextKey = ''; });   // only a card opened by this same tap takes it
    return false;
}
function closeCard() {
    cardKey = '';
    $('ch-card').hidden = true;
    clearTrip();
    if (mapA) hiCanton('');
}
function visible(ids) {
    return ids.filter((l) => mapA.getLayer(l) && mapA.getLayoutProperty(l, 'visibility') !== 'none');
}
let hoverFrame = 0, hoverEvent = null;
function onHover(e) {
    if (mode) { mapA.getCanvas().style.cursor = 'crosshair'; return; }
    if ((e.originalEvent && e.originalEvent.buttons) || mapA.isMoving()) return;
    hoverEvent = e;
    if (!hoverFrame) hoverFrame = requestAnimationFrame(() => { hoverFrame = 0; hoverCheck(hoverEvent); });
}
function hoverCheck(e) {
    const box = [[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]];   // the pins' tap area, as in onClick
    const hit = mapA.queryRenderedFeatures(e.point, { layers: visible(PEAK_LAYERS.concat('peaks-hit', 'airports', 'caves', 'wx-dots')) }).length ||
                mapA.queryRenderedFeatures(box, { layers: visible(['guests-dot']) }).length ||
                (placeNow >= 0 && $('ch-place').hidden && mapA.queryRenderedFeatures(box, { layers: visible(['vroute-case']) }).length);
    mapA.getCanvas().style.cursor = hit ? 'pointer' : '';
}
function onClick(e) {
    nextKey = '';
    if (mode === 'profile') {
        // a tap on one of the other routes chooses it; anywhere else adds a point
        const other = routes.length > 1 && mapA.getLayer('rt-other') ? mapA.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], { layers: ['rt-other'] }) : [];
        // the chosen route under the finger wins: there the tap adds a point (the routes often share stretches)
        const chosen = other.length ? mapA.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], { layers: ['rt-case'] }) : [];
        if (other.length && !chosen.length) { selectRoute(other[0].properties.r); return; }
        profileAdd(e.lngLat);
        return;
    }
    // a place's pin (small from afar, so a little room around the finger)
    const gp = mapA.getLayer('guests-dot') ? mapA.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], { layers: visible(['guests-dot']) }) : [];
    if (gp.length) {
        // a second tap on the pin whose panel is open closes it; on the pin of a hidden panel, opens it again
        if (+gp[0].properties.i === placeNow) { if (!unhidePlace()) closePlace(); return; }
        if (guestCard(gp[0].properties.i, true)) { hiCanton(''); return; }   // straight in close, or the whole trail
    }
    // the path of a place whose panel is hidden: a tap on it opens the panel again
    if (placeNow >= 0 && $('ch-place').hidden && mapA.getLayer('vroute-case') &&
        mapA.queryRenderedFeatures([[e.point.x - 8, e.point.y - 8], [e.point.x + 8, e.point.y + 8]], { layers: visible(['vroute-case', 'vroute-fill']) }).length) { unhidePlace(); return; }
    const peaks = mapA.queryRenderedFeatures(e.point, { layers: visible(PEAK_LAYERS.concat('peaks-hit')) });
    if (peaks.length) {
        const p = peaks[0].properties;
        if (again('peak:' + p.name + ':' + p.ele)) return;
        hiCanton('');
        card((b) => {
            b.append(el('p', 'ch-card-kind', 'Summit'), el('h2', null, p.name || 'Summit'));
            const dl = el('dl', 'ch-card-facts');
            if (p.ele != null && isFinite(+p.ele)) row(dl, 'Height', fmt(+p.ele) + ' m');
            const c = cantonAt(e.point);
            if (c) row(dl, 'Canton', c.properties.name);
            b.appendChild(dl);
            b.appendChild(el('p', 'ch-card-src', 'Name and height: swisstopo. Stops: Federal Office of Transport.'));
            const g = peaks[0].geometry && peaks[0].geometry.coordinates;
            nearestStop(g ? g[0] : e.lngLat.lng, g ? g[1] : e.lngLat.lat, dl);
        });
        return;
    }
    const cv = mapA.getLayer('caves') ? mapA.queryRenderedFeatures(e.point, { layers: visible(['caves']) }) : [];
    if (cv.length) {
        const c = (facts.caves || [])[cv[0].properties.i];
        if (c) {
            if (again('cave:' + cv[0].properties.i)) return;
            hiCanton('');
            card((b) => {
                b.append(el('p', 'ch-card-kind', 'Cave'), el('h2', null, String(c.name)));
                const dl = el('dl', 'ch-card-facts');
                (c.facts || []).forEach((x) => row(dl, String(x.label), String(x.value)));
                b.appendChild(dl);
                nearestStop(+c.lon, +c.lat, dl);
                if (c.note) b.appendChild(el('p', 'ch-card-note', String(c.note)));
                if (typeof c.link === 'string' && c.link.indexOf('https://') === 0) {
                    const a = el('a', 'ch-card-link', 'Official website');
                    a.href = c.link; a.target = '_blank'; a.rel = 'noopener noreferrer';
                    b.appendChild(a);
                }
                if (c.source) b.appendChild(el('p', 'ch-card-src', 'Facts: ' + String(c.source)));
            });
            return;
        }
    }
    const air = mapA.getLayer('airports') ? mapA.queryRenderedFeatures(e.point, { layers: ['airports'] }) : [];
    if (air.length) {
        const p = air[0].properties;
        if (again('air:' + p.code)) return;
        hiCanton('');
        card((b) => { b.append(el('p', 'ch-card-kind', 'Airport ' + p.code), el('h2', null, p.name)); });
        return;
    }
    if (layerOn.weather && wx) {
        const w = mapA.queryRenderedFeatures(e.point, { layers: visible(['wx-dots']) });
        if (w.length) { if (again('wx:' + JSON.stringify(w[0].properties))) return; hiCanton(''); weatherCard(w[0].properties); return; }
    }
    if (layerOn.avalanche && avalanche) {
        const a = mapA.queryRenderedFeatures(e.point, { layers: ['avalanche'] });
        if (a.length) {
            if (again('aval:' + a[0].properties.i)) return;
            if (avalancheCard(a[0].properties.i)) { hiCanton(''); return; }
            nextKey = '';   // no card for that region: the canton below must not take its key
        }
    }
    // cantons only from afar: closer in, a tap on the ground is just moving around (it closes a card, nothing more)
    const c = mapA.getZoom() < CANTON_TAP_ZOOM ? cantonAt(e.point) : null;
    if (!c) { closeCard(); return; }
    const pr = c.properties, f = facts.cantons[pr.code] || {};
    // a second tap on the canton already shown lets it go
    if (tinted === pr.code) { closeCard(); return; }
    hiCanton(pr.code);
    // minimal: the name, the capital and the languages
    card((b) => {
        b.append(el('p', 'ch-card-kind', 'Canton'), el('h2', null, pr.name));
        const bits = [f.capital, f.languages].filter(Boolean).map(String);
        b.appendChild(el('p', 'ch-card-line', bits.join(' · ')));
    }, true);
}
function cantonAt(point) {
    const hits = mapA.queryRenderedFeatures(point, { layers: ['canton-fill'] });
    return hits[0] || null;
}
