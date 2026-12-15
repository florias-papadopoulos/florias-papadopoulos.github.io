
    /* ---------- small effects, all from fixed pools: particles, floating words, tyre marks ---------- */
    var parts = [], toasts = [], MARKS = 96, markL = new Float32Array(MARKS * 2), markR = new Float32Array(MARKS * 2),
        markOn = new Uint8Array(MARKS), markN = 0, markGap = true, markD = 0, i0;
    for (i0 = 0; i0 < 70; i0++) parts.push({ t: 0, life: 1, x: 0, y: 0, vx: 0, vy: 0, s: null, k: 1, add: false });
    for (i0 = 0; i0 < 6; i0++) toasts.push({ t: 0, x: 0, y: 0, text: '', col: '#fff' });
    function spark(s, x, y, vx, vy, life, k, add) {
        for (var i = 0; i < parts.length; i++) if (parts[i].t <= 0) {
            var p = parts[i];
            p.t = p.life = life; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.s = s; p.k = k; p.add = !!add;
            return;
        }
    }
    function puffs(x, y, n) { for (var i = 0; i < n; i++) spark(sprPuff, x, y, (Math.random() - 0.5) * 120, (Math.random() - 0.5) * 120, 0.5, 1.2, false); }
    function toast(text, col, x, y) {
        var best = toasts[0], i;
        for (i = 1; i < toasts.length; i++) if (toasts[i].t < best.t) best = toasts[i];
        best.t = 1.2; best.text = text; best.col = col || '#fff'; best.x = x === undefined ? car.x : x; best.y = y === undefined ? car.y + 74 : y;
    }

    /* ---------- the car ---------- */
    /* h: where the nose points, p: where the car really goes (both angles from straight up, right is positive).
       slide: -1, 0 or 1 while sliding; charge: seconds of this slide; boost, hidden, bump: seconds left */
    var car = { x: 0, y: START, v: 0, h: 0, p: 0, steer: 0, slide: 0, same: 0, charge: 0, lvl: 0, vis: 0, boost: 0, hidden: 0, bump: 0,
                off: 0, along: 0, onRoad: true, brake: false };
    var inSteer = 0, inBrake = false;                      /* what the player asks for: -1, 0, 1 and the brake */
    var gotStars = 0, gotItems = 0, slideT = 0, nearN = 0, expo = 0, taken = 0, bonus = 0, score = 0;
    function scoreNow() {
        return Math.round(PTS.dist * progress(car.y)) + gotStars * PTS.star + gotItems * PTS.item +
            Math.floor(Math.min(slideT, PTS.slideMax) * PTS.slide) + Math.min(nearN, PTS.nearMax) * PTS.near + bonus;
    }
    function shoulder(y) {                                 /* the strip beside the road, changing smoothly between sectors */
        var a = clamp((y - S1 + 100) / 200, 0, 1), b = clamp((y - S2 + 100) / 200, 0, 1);
        return SH[0] + (SH[1] - SH[0]) * a + (SH[2] - SH[1]) * b;
    }
    function endSlide(ok) {
        var c = car.charge;
        car.slide = 0; car.charge = 0; car.lvl = 0;
        if (!ok || c < CHARGE[0]) return;
        car.boost = Math.max(car.boost, 0.35 + 0.8 * c);
        api.sfx('jump');
        toast(c >= CHARGE[2] ? 'Big boost!' : 'Boost!', c >= CHARGE[2] ? '#ff9ad6' : c >= CHARGE[1] ? '#ffd84a' : '#eaf6ff');
    }
    function bump(keep, text) {
        car.v *= keep; car.bump = 0.7; car.boost = 0;
        if (car.slide) endSlide(false);
        if (!CALM) shakeT = 0.3;
        api.sfx('hit');
        puffs(car.x, car.y + 10, 4);
        if (text) toast(text, '#ffb0a3');
    }
    function driveCar(dt) {
        var st = state === 'run' ? inSteer : 0, sec = sectorOf(car.y), top = L.top * SPD[sec], A, slip, lim, wall, ac, i, f;
        road(car.y); A = Math.atan(RSL);
        car.onRoad = Math.abs(car.off) <= RW + 2;
        car.brake = state === 'run' && inBrake;
        /* the nose: steering turns it, with no steering it swings back along the road */
        car.steer = toward(car.steer, st, (st ? 7 : 9) * dt);
        car.h += car.steer * TURN * (car.slide ? 1.15 : 1) * clamp(car.v / (0.35 * L.top), 0.25, 1) * dt;
        if (!st && !car.slide) car.h += (A - car.h) * Math.min(1, L.assist * dt);   /* a sliding car keeps its angle between two pushes */
        car.h = clamp(car.h, A - REL, A + REL);
        /* the path follows the nose, slower while sliding */
        car.p += (car.h - car.p) * Math.min(1, (car.slide ? GRIP_SLIDE : GRIP) * dt);
        slip = car.h - car.p;
        if (!car.slide) {
            if (Math.abs(slip) > SLIP_ON && Math.abs(car.steer) > 0.6 && car.v > 0.6 * L.top && car.onRoad && car.bump <= 0 && state === 'run') {
                car.slide = slip > 0 ? 1 : -1; car.same = 0; car.charge = 0; car.lvl = 0;
            }
        } else {
            /* a slide lasts while the nose really points into the turn (short gaps in the steering are fine). Steering
               the other way, or straightening, ends it and fires the boost; leaving the road or slowing down loses it */
            if (slip * car.slide > SLIP_KEEP) { car.same = 0; car.charge = Math.min(CHARGE_MAX, car.charge + dt); slideT += dt; }
            else car.same += dt;
            if (car.lvl < 3 && car.charge >= CHARGE[car.lvl]) { car.lvl++; api.sfx('tap'); }
            if (!car.onRoad || car.v < 0.5 * L.top || state !== 'run') endSlide(false);
            else if (st === -car.slide || car.same > 0.25) endSlide(true);
        }
        /* how the car looks: the nose swings out further than it really points while sliding */
        car.vis += ((car.slide ? car.slide * 0.3 : 0) - car.vis) * Math.min(1, 9 * dt);
        /* speed: it accelerates by itself */
        lim = top * (car.boost > 0 ? BOOST : 1) * (car.slide ? 0.94 : 1);
        if (!car.onRoad) lim = Math.min(lim, top * L.off);
        if (state === 'ready' || state === 'caught') lim = 0;
        if (car.brake) car.v = Math.max(Math.min(car.v, top * 0.25), car.v - top * 1.5 * dt);
        else if (car.v < lim) car.v = Math.min(lim, car.v + top * (car.boost > 0 ? 2.2 : 0.5) * dt);
        else car.v = Math.max(lim, car.v - top * (state === 'caught' ? 1.2 : car.onRoad ? 0.45 : 1.6) * dt);
        car.x += car.v * Math.sin(car.p) * dt; car.y += car.v * Math.cos(car.p) * dt;
        if (car.boost > 0) car.boost -= dt;
        if (car.bump > 0) car.bump -= dt;
        if (car.hidden > 0) car.hidden -= dt;
        /* the wall beside the road (houses, railing, cliff, guard rail): the car scrapes along it */
        road(car.y); A = Math.atan(RSL);
        ac = (car.x - RX) * RC; wall = RW + shoulder(car.y) - 13;
        if (Math.abs(ac) > wall) {
            ac = ac > 0 ? wall : -wall; car.x = RX + ac / RC;
            car.h += (A - car.h) * Math.min(1, 8 * dt); car.p += (A - car.p) * Math.min(1, 8 * dt);
            if (car.bump <= 0 && car.v > top * 0.4) bump(0.78, 'Scrape!');
        }
        car.off = ac; car.along = car.v * Math.cos(car.p - A);
        /* tyre marks and sparkles while sliding, a streak while boosting */
        if (car.slide || (car.brake && car.v > top * 0.4)) {
            f = car.h + car.vis; markD += car.v * dt;
            if (markD > 9 || markGap) {                    /* a point of both rear tyres every few units */
                markD = 0; i = markN % MARKS; markOn[i] = markGap ? 0 : 1; markGap = false; markN++;
                markL[i * 2] = car.x - 12 * Math.cos(f) - 22 * Math.sin(f); markL[i * 2 + 1] = car.y + 12 * Math.sin(f) - 22 * Math.cos(f);
                markR[i * 2] = car.x + 12 * Math.cos(f) - 22 * Math.sin(f); markR[i * 2 + 1] = car.y - 12 * Math.sin(f) - 22 * Math.cos(f);
            }
            if (car.slide && car.lvl && Math.random() < (CALM ? 0.25 : 0.6)) {
                spark(sprSpark[car.lvl - 1], car.x - 22 * Math.sin(f) + (Math.random() - 0.5) * 30, car.y - 22 * Math.cos(f) + (Math.random() - 0.5) * 10,
                    (Math.random() - 0.5) * 60, -30 - Math.random() * 60, 0.45, 0.8 + Math.random() * 0.7, true);
            }
        } else markGap = true;
        if (car.boost > 0 && Math.random() < (CALM ? 0.2 : 0.7)) {
            f = car.h;
            spark(sprSpark[1], car.x - 30 * Math.sin(f) + (Math.random() - 0.5) * 16, car.y - 30 * Math.cos(f), 0, -40, 0.3, 1, true);
        }
    }

    /* ---------- touching things: pickups, bumps, near misses ---------- */
    var HIDE = 4.5;
    function nearMiss(x, y) {
        if (!car.onRoad || car.bump > 0) return;           /* only a clean pass counts */
        nearN++;
        if (nearN <= PTS.nearMax) { toast('Close! +' + PTS.near, '#9fe8ff', x, y + 30); api.sfx('point'); }
        slipNearest();
    }
    /* the car against a box that lies along the road at (x, y), half sizes a (across) and b (along): 0 nothing,
       1 touching, 2 passing close beside it. BX is how far the car is past it, BA its side (across, signed) */
    var BX = 0, BA = 0, DT = 0.016;                        /* DT: the length of this frame */
    function touch(x, y, a, b) {
        var dx = car.x - x, dy = car.y - y;
        road(y);
        BX = (dx * RSL + dy) * RC; BA = (dx - dy * RSL) * RC;
        if (Math.abs(BX) >= b + 23) return 0;
        return Math.abs(BA) < a + 13 ? 1 : Math.abs(BA) < a + 25 ? 2 : 0;
    }
    function pushOut(a) {                                  /* after touch(): move the car sideways out of the box, quickly but not in one jump */
        road(car.y);
        car.x += (BA >= 0 ? 1 : -1) * Math.min(a + 14 - Math.abs(BA), 320 * DT) / RC;
    }
    function hitThings() {
        var i, o, c;
        while (oLo < objs.length && objs[oLo].y < car.y - 280) oLo++;
        for (i = oLo; i < objs.length && (o = objs[i]).y < car.y + 140; i++) {
            if (!o.on || o.fly > 0) continue;
            c = touch(o.x, o.y, o.a, o.b);
            if (!SOLID[o.k]) {
                if (Math.abs(BX) < 32 && Math.abs(BA) < o.a + 17) {
                    o.on = false;
                    if (o.k === 'star') { gotStars++; api.sfx('point'); spark(sprSpark[1], o.x, o.y, 0, 60, 0.4, 2, true); }
                    else if (o.k === 'shades') { gotItems++; car.hidden = HIDE; api.sfx('pop'); toast('Sunglasses: nobody knows you', '#ff9ad6'); loseSight(); }
                    else { gotItems++; car.boost = Math.max(car.boost, 1.3); api.sfx('jump'); toast('Turbo!', '#9fe8ff'); }
                }
            } else if (c === 1) {
                o.near = false; o.hitOnce = true;
                if (o.k === 'cone' || o.k === 'board') {   /* light things fly off */
                    o.fly = 0.7; o.vx = (BA >= 0 ? -1 : 1) * (60 + Math.random() * 80) + car.v * Math.sin(car.p) * 0.5; o.vy = car.v * 0.7;
                    if (car.bump <= 0) bump(o.k === 'cone' ? 0.85 : 0.65, o.k === 'cone' ? 'Cone!' : 'Bump!');
                } else {
                    pushOut(o.a);
                    if (car.bump <= 0) bump(0.55, o.k === 'rock' ? 'Rock!' : 'Bump!');
                }
            } else if (c === 2 && !o.hitOnce && o.k !== 'cone') o.near = true;
            else if (o.near && BX > o.b + 23) { o.near = false; o.hitOnce = true; nearMiss(o.x, o.y); }
        }
    }
    function moveThings(dt) {                              /* knocked cones and boards slide away and vanish */
        for (var i = oLo, o; i < objs.length && (o = objs[i]).y < car.y + 900; i++) if (o.fly > 0) {
            o.fly -= dt; o.x += o.vx * dt; o.y += o.vy * dt; o.vy *= 1 - 2.5 * dt; o.vx *= 1 - 2.5 * dt; o.rot += 9 * dt;
            if (o.fly <= 0) o.on = false;
        }
    }
