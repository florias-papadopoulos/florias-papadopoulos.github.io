
    /* ---------- controls ---------- */
    /* Keys: left and right (or A and D) steer, down (or S, or Space) brakes.
       Touch: a finger on the left or right half steers that way. Both halves at once brake: fingers that land
       together brake straight on, a second finger added later brakes while the first keeps steering. A thumb that
       lands just before the other lifts (changing sides) counts as neither for a moment, so it never brakes by mistake. */
    var keyL = false, keyR = false, keyB = false, fingers = {};
    function begin() {
        if (state !== 'ready') return;
        state = 'run'; hint.hidden = true; banner('The night city');
    }
    function sideOf(e) { var r = wrap.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; }
    api.on(wrap, 'pointerdown', function (e) {
        e.preventDefault();
        if (state === 'over') return;
        fingers[e.pointerId] = { side: sideOf(e), t: performance.now() };
        begin();
    });
    api.on(wrap, 'pointermove', function (e) {             /* a finger that slides over the middle changes sides */
        var f = fingers[e.pointerId], r;
        if (!f) return;
        r = wrap.getBoundingClientRect();
        if ((e.clientX - r.left - r.width / 2) * f.side < -14) f.side = -f.side;
    });
    function lift(e) { delete fingers[e.pointerId]; }
    api.on(window, 'pointerup', lift);
    api.on(window, 'pointercancel', lift);
    api.on(wrap, 'touchmove', function (e) { e.preventDefault(); }, { passive: false });
    api.on(wrap, 'contextmenu', function (e) { e.preventDefault(); });
    function keyOf(e) {
        var c = e.code;
        return c === 'ArrowLeft' || c === 'KeyA' ? 'l' : c === 'ArrowRight' || c === 'KeyD' ? 'r' :
            c === 'ArrowDown' || c === 'KeyS' || c === 'Space' ? 'b' : c === 'ArrowUp' || c === 'KeyW' ? 'u' : '';   /* up: only kept from scrolling the page */
    }
    api.on(document, 'keydown', function (e) {
        var k = keyOf(e), a;
        if (!k || state === 'over' || e.ctrlKey || e.metaKey || e.altKey) return;
        a = document.activeElement;                        /* Space must not also press a focused button */
        if (a && (a.tagName === 'BUTTON' || a.tagName === 'SELECT')) a.blur();
        e.preventDefault();
        if (k === 'l') keyL = true; else if (k === 'r') keyR = true; else if (k === 'b') keyB = true;
        begin();
    });
    api.on(document, 'keyup', function (e) {
        var k = keyOf(e);
        if (k === 'l') keyL = false; else if (k === 'r') keyR = false; else if (k === 'b') keyB = false;
    });
    api.on(window, 'blur', function () { keyL = keyR = keyB = false; fingers = {}; });
    function readInput() {
        var st = (keyR ? 1 : 0) - (keyL ? 1 : 0), br = keyB, l = null, r = null, id, f, older, newer;
        for (id in fingers) {
            f = fingers[id];
            if (f.side < 0) { if (!l || f.t < l.t) l = f; } else if (!r || f.t < r.t) r = f;
        }
        if (l && r) {
            older = l.t <= r.t ? l : r; newer = older === l ? r : l;
            if (newer.t - older.t < 90) { br = true; st = 0; }                 /* both thumbs down together: brake */
            else if (performance.now() - newer.t < 200) st = 0;                /* changing sides */
            else { br = true; st = older.side; }                               /* a second thumb added: brake in the turn */
        } else if (l) st = -1;
        else if (r) st = 1;
        inSteer = st; inBrake = br;
    }

    /* ---------- a run: start, the loop, the two endings ---------- */
    var lastSec = 0, nearGate = false, shown = -1, stopLoop = null;
    function reachBorder() {
        var tf = clamp(1 - (time - L.par) / (0.6 * L.par), 0, 1), ef = 1 - 0.6 * Math.min(1, taken), i;
        state = 'won'; endT = 0;
        /* a third for getting there, the rest shrinks with the time over par and with the exposure taken on the way */
        bonus = Math.round(PTS.finish * (1 / 3 + 2 / 3 * tf * ef));
        api.sfx('win'); api.cat('happy');
        toast('Border crossed! +' + bonus, '#ffe45c');
        for (i = 0; i < 14; i++) spark(sprSpark[i % 3], car.x + (Math.random() - 0.5) * 120, car.y + Math.random() * 80, (Math.random() - 0.5) * 80, 60 + Math.random() * 80, 0.9, 1.6, true);
    }
    function finish() {
        var win = state === 'won', lines = [
            'Tomorrow\'s front page: "Mystery ' + PET + ' flees town in a tiny car".',
            'The ' + PET + ' is on every front page by breakfast.',
            'Front page news: one ' + PET + ', two paws on the wheel, no comment.'
        ], text;
        state = 'over'; score = scoreNow(); api.score(score);
        if (win) {
            text = 'Across the border in ' + clockText(time) + '\n' +
                (DOG ? 'The cameras got a wagging tail and nothing else.' : 'The cameras got two tail lights and nothing else.') + '\n' +
                'Stars ' + gotStars + ' of ' + NSTAR + ', sliding ' + slideT.toFixed(1) + ' s, near misses ' + nearN + ', film used ' + Math.round(Math.min(1, taken) * 100) + '%.';
        } else {
            text = 'Caught on camera\n' + lines[(Math.random() * lines.length) | 0] + '\n' +
                'You got ' + Math.round(progress(car.y) * 100) + '% of the way to the border.';
        }
        if (stopLoop) stopLoop();
        api.end({ score: score, win: win, text: text });
    }
    function update(dt) {
        var i, p, sec, look, c0, half, tx;
        DT = dt; clock += dt;
        readInput();
        if (state === 'run') {
            time += dt;
            driveCar(dt); hitThings(); driveTraffic(dt); driveCrew(dt);
            sec = sectorOf(car.y);
            if (sec !== lastSec) { lastSec = sec; banner(sec === 1 ? 'The long bridge' : 'The coast road'); api.sfx('move'); }
            if (!nearGate && car.y > GATE - 1500) { nearGate = true; banner('The border is close'); }
            if (state === 'run' && car.y >= GATE) reachBorder();
        } else if (state === 'caught' || state === 'won') {
            endT += dt;
            driveCar(dt); driveTraffic(dt); driveCrew(dt);
            if (endT > (state === 'won' ? 1.5 : 1.4)) { finish(); return; }
        }
        moveThings(dt);
        for (i = 0; i < parts.length; i++) { p = parts[i]; if (p.t > 0) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; } }
        for (i = 0; i < toasts.length; i++) if (toasts[i].t > 0) toasts[i].t -= dt;
        if (bannerT > 0) bannerT -= dt;
        if (shakeT > 0) shakeT -= dt;
        if (whiteT > 0) whiteT -= dt * 1.5;
        gateOpen = toward(gateOpen, car.y > GATE - 640 && car.y < GATE + 110 ? 1 : 0, 2.4 * dt);
        /* the camera looks ahead along the road, and pulls back a little during a boost */
        zf += ((car.boost > 0 ? (CALM ? 0.96 : 0.91) : 1) - zf) * Math.min(1, 3 * dt);
        look = 0.85 * H * CARY / zoom; half = W / 2 / zoom;
        road(car.y); c0 = RX; road(car.y + look);
        tx = clamp(0.5 * c0 + 0.5 * RX + 0.25 * (car.x - c0), car.x - half * 0.6, car.x + half * 0.6);
        camX += (tx - camX) * Math.min(1, 5 * dt); camY = car.y;
        if (state !== 'over') { score = scoreNow(); if (score !== shown) { shown = score; api.score(score); } }
    }
    function fit(s) {
        W = s.w; H = s.h; dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
        /* the zoom gives every difficulty about the same time to see the road ahead: 1.3 s or more at top speed on a
           small phone (375 x 667). A phone held sideways (wide and short) zooms out further and drives lower on the
           screen, so it sees about as much road ahead as upright. */
        var side = W > H && H < 420;
        CARY = side ? 0.8 : 0.72;
        zoom = clamp(Math.min(W / 460, H / 720), side ? 0.45 : 0.6, 1.3) * clamp(Math.pow(370 / L.top, 0.6), 0.9, 1.12);
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        cv.style.width = W + 'px'; cv.style.height = H + 'px';
        dawnGrad = g.createLinearGradient(0, 0, 0, H * 0.7);
        dawnGrad.addColorStop(0, 'rgba(255,150,96,.55)'); dawnGrad.addColorStop(0.45, 'rgba(255,186,140,.2)'); dawnGrad.addColorStop(1, 'rgba(255,200,160,0)');
        draw();
    }

    /* a slow phone: when more than 2 frames in 10 come late (under about 38 per second) for 2 seconds of driving, the
       canvas is drawn at a lower pixel ratio (2, then 1.5, then 1), which keeps the drive smooth */
    var maxDpr = 2, paceT = 0, paceN = 0, paceSlow = 0;
    function pace(dt) {
        if (state !== 'run' || dt > 0.2 || dpr <= 1) return;
        paceT += dt; paceN++; if (dt > 0.026) paceSlow++;
        if (paceT < 2) return;
        if (paceSlow > paceN * 0.2) { maxDpr = Math.max(1, dpr - 0.5); fit(api.size()); }
        paceT = paceN = paceSlow = 0;
    }

    buildRoad(); placeThings(); buildScenery(); initCrew();
    lastRow = S1 + 420 - L.rowGap;                         /* the first row of traffic waits a little way onto the bridge */
    road(START); car.x = camX = RX;
    api.onResize(fit);
    fit(api.size());
    api.score(0);
    stopLoop = api.loop(function (dt) { pace(dt); update(Math.min(dt, 0.05)); if (state !== 'over') draw(); });
});
