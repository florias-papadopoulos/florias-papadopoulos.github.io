
    /* ---------- the rules: moving, jumping, sliding, beads and bracelets, hits, the end ---------- */
    var parts = [], texts = [], celeCols = [], lastPop = 0;
    (function () {
        var i;
        for (i = 0; i < 90; i++) parts.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, gr: 0, t: 0, life: 1, col: '#fff', r: 2, st: false });
        for (i = 0; i < 6; i++) texts.push({ on: false, x: 0, y: 0, t: 0, s: '', col: '#fff' });
        for (i = 0; i < STRING; i++) celeCols.push('#fff');
    })();
    function part(x, y, vx, vy, gr, life, col, r, st) {
        for (var i = 0; i < parts.length; i++) if (!parts[i].on) {
            var p = parts[i];
            p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.gr = gr; p.t = 0; p.life = life; p.col = col; p.r = r; p.st = !!st;
            return;
        }
    }
    function burst(x, y, n, cols, v, st) {
        if (api.reducedMotion) n = Math.ceil(n / 3);
        for (var i = 0; i < n; i++) {
            var a = Math.random() * TAU, sp = v * (0.4 + Math.random() * 0.6);
            part(x, y, Math.cos(a) * sp, Math.sin(a) * sp - v * 0.4, 700, 0.5 + Math.random() * 0.4, cols[i % cols.length], 2.5 + Math.random() * 3, st);
        }
    }
    function confetti(e) {
        var E = ERAS[e], n = api.reducedMotion ? 6 : 26, i, side;
        for (i = 0; i < n; i++) {
            side = i % 2 ? 1 : -1;
            part(CX + side * CWH * S0 * (0.7 + Math.random() * 0.4), GY - S0 * 0.2, -side * (20 + Math.random() * 120), -(260 + Math.random() * 300),
                620, 1 + Math.random() * 0.6, i % 3 ? E.chip : i % 2 ? E.acc : '#ffffff', 3 + Math.random() * 3, i % 4 === 0);
        }
    }
    function floatText(x, y, s, col) {
        for (var i = 0; i < texts.length; i++) if (!texts[i].on) {
            texts[i].on = true; texts[i].x = x; texts[i].y = y; texts[i].t = 0; texts[i].s = s; texts[i].col = col;
            return;
        }
    }
    function tip(key, text) {
        if (tipSeen[key]) return;
        tipSeen[key] = true; tipText = text; tipT = 2.6;
    }
    function score() { return Math.floor(scoreF + bonus); }
    function cellOf(o, lane) { return lane === 0 ? o.c0 : lane === 1 ? o.c1 : o.c2; }
    function setCell(o, lane, v) { if (lane === 0) o.c0 = v; else if (lane === 1) o.c1 = v; else o.c2 = v; }

    /* what the player asks for */
    function wantLane(d) {
        var n = clamp(pet.lane + d, 0, 2);
        if (n !== pet.lane) { pet.lane = n; api.sfx('move'); } else pet.bump = d * 0.16;
    }
    function doJump() {
        pet.slide = 0; pet.slideBuf = 0; pet.jumpBuf = 0;
        pet.air = true; pet.vy = JUMP_V;
        api.sfx('jump');
        if (!api.reducedMotion) for (var i = 0; i < 4; i++) part(petSX() + (Math.random() - 0.5) * S0 * 0.4, GY, (Math.random() - 0.5) * 80, -30 - Math.random() * 40, 0, 0.35, 'rgba(255,255,255,.7)', 3 + Math.random() * 3, false);
    }
    function doSlide() { pet.slideBuf = 0; pet.slide = SLIDE_T; api.sfx('move'); }
    function wantJump() { if (pet.air) pet.jumpBuf = BUF; else doJump(); }
    function wantSlide() {
        if (pet.air) { if (pet.vy > -FALL) pet.vy = -FALL; pet.slideBuf = 0.45; pet.jumpBuf = 0; }   /* drop fast, then slide */
        else doSlide();
    }

    function takeBead(o) {
        var E = ERAS[o.era], x = petSX(), y = GY - (pet.y + 0.4) * S0;
        o.got = true;
        beadCols[beads] = E.bead[o.ci]; beads++; beadsAll++; bonus += BEAD_PTS;
        if (time - lastPop > 0.07) { api.sfx('pop'); lastPop = time; }
        part(x, y, (Math.random() - 0.5) * 60, -120, 300, 0.4, E.bead[o.ci], 3, true);
        if (beads >= STRING) {                              /* thirteen: a bracelet */
            for (var i = 0; i < STRING; i++) celeCols[i] = beadCols[i];
            beads = 0; bracelets.push(curEra); bonus += BRACELET_PTS;
            var grew = mult < L.cap;
            if (grew) mult++;
            cele = 1; celeEra = curEra; popT = 0.5;
            api.sfx('point'); api.cat('happy');
            floatText(x, y - S0 * 0.5, 'Bracelet! +' + BRACELET_PTS, '#ffffff');
            if (grew) floatText(x, y - S0 * 0.5 - 24, 'x' + mult, ERAS[curEra].chip);
            burst(x, y, 12, [E.bead[0], E.bead[1], '#ffffff'], 240, true);
        }
    }
    function crash(o, lane) {
        var E = ERAS[o.era], x = CX + (lane - 1 - camX) * S0, y = GY - S0 * 0.5, bar = o.hi && cellOf(o, lane) !== 2;
        if (star <= 0 && inv > 0) return;
        if (bar) o.hi = false; else setCell(o, lane, 0);    /* the hazard is knocked away */
        if (star > 0) {                                     /* sparkling: it bursts, no harm done */
            burst(bar ? petSX() : x, y, 12, [E.chip, E.acc, '#fff6b0'], 280, true);
            api.sfx('pop');
            return;
        }
        burst(x, y, 14, [E.chip, E.acc, E.ink], 300, false);
        for (var i = 0; i < beads; i++) part(petSX(), y, (Math.random() - 0.5) * 420, -150 - Math.random() * 260, 900, 0.9, beadCols[i], 4, false);
        lives--; inv = BLINK_T; mult = 1; beads = 0; speedF = 0.55; shake = 0.3;
        api.sfx('hit'); api.cat('sad');
        if (lives <= 0) {
            state = 'over'; overT = 0; pet.slide = 0; pet.air = false; pet.y = 0;
            api.sfx('lose');
        }
    }
    function finish() {
        var n = bracelets.length, lap = Math.floor(eraN / NERA);
        api.end({ score: score(), win: false,
            text: 'The ' + PET + ' made it to ' + ERAS[curEra].name + (lap ? ' (lap ' + (lap + 1) + ')' : '') + '\n' +
                n + (n === 1 ? ' bracelet' : ' bracelets') + ' made, ' + eraN + (eraN === 1 ? ' era' : ' eras') + ' crossed' });
    }

    function easePose(dt) {
        var a = Math.min(1, dt * 14);
        pet.slideK += ((pet.slide > 0 || state === 'over' ? 1 : 0) - pet.slideK) * a;
        pet.airK += ((pet.air ? 1 : 0) - pet.airK) * a;
        pet.ph += dt * (7 + speed * 0.55);
        camX += (pet.x * 0.3 - camX) * Math.min(1, dt * 8);
    }
    function updateFx(dt) {
        var i, p;
        for (i = 0; i < parts.length; i++) {
            p = parts[i];
            if (!p.on) continue;
            p.t += dt;
            if (p.t >= p.life) { p.on = false; continue; }
            p.vy += p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        }
        for (i = 0; i < texts.length; i++) if (texts[i].on) { texts[i].t += dt; texts[i].y -= 34 * dt; if (texts[i].t > 1.1) texts[i].on = false; }
        if (shake > 0) shake -= dt;
        if (bannerT > 0) bannerT -= dt;
        if (tipT > 0) tipT -= dt;
        if (cele > 0) cele -= dt / 0.95;
        if (popT > 0) popT -= dt;
    }
    function over(z0, z1, w) { return z0 >= -w && z1 <= w; }

    function update(dt) {
        var i, o, z0, z1, lane, c, d0, tx, dx, st;
        time += dt;
        updateFx(dt);
        if (state === 'ready') {
            speed = 5; dist += speed * dt; genZ = dist;
            easePose(dt);
            return;
        }
        if (state === 'over') {
            overT += dt;
            speed = Math.max(0, speed - dt * 30); dist += speed * dt;
            pet.lean += (0 - pet.lean) * Math.min(1, dt * 10);
            easePose(dt);
            if (overT > 1.1 && !ended) { ended = true; finish(); }
            return;
        }
        cruise = Math.min(L.vmax, cruise + L.ramp * dt);
        speedF = Math.min(1, speedF + dt * 0.45);
        speed = cruise * speedF;
        d0 = dist; dist += speed * dt; eraClock += dt;
        scoreF += speed * dt * mult;
        if (inv > 0) inv -= dt;
        if (star > 0) { star -= dt; if (star <= 0) inv = Math.max(inv, 0.8); }   /* a moment to get clear when it ends */

        /* across: snap to the lane asked for */
        tx = pet.lane - 1 + pet.bump; dx = tx - pet.x; st = LANE_V * dt;
        pet.bump *= Math.max(0, 1 - dt * 12);
        if (Math.abs(dx) <= st) pet.x = tx; else pet.x += dx > 0 ? st : -st;
        pet.lean += ((Math.abs(dx) > 0.03 ? (dx > 0 ? 0.32 : -0.32) : 0) - pet.lean) * Math.min(1, dt * 18);

        /* up and down */
        if (pet.jumpBuf > 0) pet.jumpBuf -= dt;
        if (pet.slideBuf > 0) pet.slideBuf -= dt;
        if (pet.air) {
            pet.vy -= GRAV * dt; pet.y += pet.vy * dt;
            if (pet.y <= 0) { pet.y = 0; pet.vy = 0; pet.air = false; }
        }
        if (!pet.air) {
            if (pet.jumpBuf > 0) doJump();
            else if (pet.slideBuf > 0) doSlide();
        }
        if (pet.slide > 0) { pet.slide -= dt; if (pet.slide <= 0 && pet.keySlide) pet.slide = 0.04; }
        easePose(dt);

        /* what the pet meets on this stretch (from d0 to dist) */
        lane = clamp(Math.round(pet.x + 1), 0, 2);
        for (i = 0; i < things.length; i++) {
            o = things[i]; z1 = o.wz - dist;
            if (z1 > 34) break;
            z0 = o.wz - d0;
            if (o.t === T_BEAD) {
                if (!o.got && over(z0, z1, 0.55) && Math.abs(pet.x - o.x) < 0.62 && Math.abs(pet.y + 0.3 - o.y) < 0.68) takeBead(o);
            } else if (o.t === T_ROW) {
                if (o.done) continue;
                if (z1 < -0.6) { o.done = true; continue; }
                if (z1 < 30) {                              /* a word of help the first time a kind of row comes up */
                    if (o.hi) tip('hi', api.touch ? 'Slide under: swipe down' : 'Slide under: ↓');
                    else if (o.c0 === 1 && o.c1 === 1 && o.c2 === 1) tip('low', api.touch ? 'Jump: tap or swipe up' : 'Jump: ↑ or space');
                }
                if (!over(z0, z1, 0.5)) continue;
                c = cellOf(o, lane);
                if (c === 2) crash(o, lane);
                else if (c === 1 && over(z0, z1, 0.42) && pet.y < 0.36) crash(o, lane);
                else if (o.hi && over(z0, z1, 0.3) && !(pet.slide > 0 && !pet.air)) crash(o, lane);
                if (state !== 'run') return;
            } else if (o.t === T_STAR) {
                if (!o.got && over(z0, z1, 0.6) && Math.abs(pet.x - o.x) < 0.7 && pet.y < 1) {
                    o.got = true; star = STAR_T; inv = 0;
                    api.sfx('point'); api.cat('wow');
                    floatText(petSX(), GY - S0 * 0.9, 'Sparkle!', '#fff6b0');
                    burst(petSX(), GY - S0 * 0.4, 14, ['#ffd23f', '#fff6b0', '#ffffff'], 260, true);
                }
            } else if (o === gate && z1 <= 0) enterEra(o);
        }
        while (things.length && things[0].wz - dist < -3.4) pool.push(things.shift());
        generate();
        skyT = gate ? clamp(1 - (gate.wz - dist) / (speed * 1.8 + 0.01), 0, 1) : 0;   /* the next sky fades in */
        if (score() !== shown) { shown = score(); api.score(shown); }
    }
