
    /* ---------- traffic on the bridge: rows of slow cars in three lanes ---------- */
    /* Fair by construction: every car drives at the same speed, so the rows keep their distance (rowGap); a row has
       one car, or two with one lane left free, and the free lane of the next two-car row is the same or the one
       beside it. A row appears far ahead of the screen. At the end of the bridge the cars pull over and stop. */
    var traffic = [], lastRow = 0, freeLane = 1, tRnd = rng(L.seed + 303), VT = 0.45, LANES = [-0.62, 0, 0.62];
    for (i0 = 0; i0 < 18; i0++) traffic.push({ on: false, y: 0, x: 0, fr: 0, v: 0, spr: 0, near: false, done: false, wob: 0, rot: 0 });
    function addCar(y, lane) {
        for (var i = 0, t; i < traffic.length; i++) if (!traffic[i].on) {
            t = traffic[i];
            t.on = true; t.y = y + (tRnd() - 0.5) * 36; t.fr = LANES[lane]; t.v = VT * L.top; t.spr = (tRnd() * 5) | 0;
            t.near = false; t.done = false; t.wob = 0;
            return;
        }
    }
    function driveTraffic(dt) {
        var i, t, c, f, lane, out;
        if (car.y > S1 - 1300) { road(lastRow); lastRow += VT * L.top * RC * dt; }
        if (lastRow + L.rowGap < S2 - 900 && lastRow + L.rowGap - car.y < 1150) {
            lastRow += L.rowGap;
            if (tRnd() < L.two) {
                f = freeLane = clamp(freeLane + ((tRnd() * 3) | 0) - 1, 0, 2);
                for (lane = 0; lane < 3; lane++) if (lane !== f) addCar(lastRow, lane);
            } else addCar(lastRow, (tRnd() * 3) | 0);
        }
        for (i = 0; i < traffic.length; i++) {
            t = traffic[i];
            if (!t.on) continue;
            road(t.y);
            if (t.y > S2 - 150) {                          /* the bridge ends: onto the verge, and stop */
                out = (RW + 14) / RW;
                t.fr = toward(t.fr, t.fr >= 0 ? out : -out, 0.7 * dt);
                if (Math.abs(t.fr) > 1.1) t.v = toward(t.v, 0, VT * L.top * 0.8 * dt);
            }
            t.y += t.v * RC * dt; road(t.y); t.x = RX + t.fr * RW / RC;
            if (t.wob > 0) t.wob -= dt;
            t.rot = Math.atan(RSL) + (t.wob > 0 ? Math.sin(t.wob * 30) * 0.12 : 0);
            if (t.y < car.y - 380) { t.on = false; continue; }
            if (state !== 'run') continue;
            c = touch(t.x, t.y, 15, 27);
            if (c === 1) {
                pushOut(15); t.near = false; t.done = true;
                if (car.bump <= 0) { t.wob = 0.5; bump(0.6, 'Bump!'); toast('Honk!', '#ffe45c', t.x, t.y + 44); }
            } else if (c === 2 && !t.done) t.near = true;
            else if (t.near && BX > 50) { t.near = false; t.done = true; nearMiss(t.x, t.y); }
        }
    }

    /* ---------- the paparazzi ---------- */
    /* A pursuer attacks in rounds. Hunting (mode 0): it sprints for a moment, then drives at "chase" speed and tries to
       pull alongside; while close its camera flashes and the meter fills. After "snap" seconds of photos (or when it
       cannot get near for a while) it rests (mode 1): it falls back and reloads. Only "pack" of them attack at the same
       time, the others wait their turn. Far behind, a pursuer always catches up to the edge of the screen. Boosts open
       the gap, bumps close it, a near miss makes one of them slip. */
    var crew = [], calmT = 0, endT = 0, whiteT = 0, BAND = 185;   /* BAND: how far behind a resting pursuer waits, just in view */
    function initCrew() {
        L.crew.forEach(function (c, i) {
            var van = c[0] === 'van', a = c[1];
            crew.push({ van: van, on: false, y: 0, x: 0, off: 0, v: 0, side: i % 2 ? 1 : -1, gap: van ? 96 : 6 + 19 * i, R: van ? 170 : 130, spr: i % 3,
                joinY: a <= 0 ? -1 : a < 1 ? START + a * (S1 - START) : a < 2 ? S1 + 300 + (a - 1) * (S2 - S1) : S2 + 300 + (a - 2) * (GATE - S2),
                mode: 0, t: 0, snap: 0, slip: 0, close: 0, fl: 0, glow: 0, rot: 0 });
        });
    }
    function dodge(q, o) {                                 /* the sideways place a pursuer wants, moved around what stands on the road */
        var i, ob, t, d, m = q.van ? 10 : 0, busy = 0, best = -1;
        for (i = oLo; i < objs.length && (ob = objs[i]).y < q.y + 150; i++)
            if (ob.on && SOLID[ob.k] && ob.y > q.y - 40 && Math.abs(ob.off - o) < ob.a + 20 + m) o = ob.off + (q.off >= ob.off ? 1 : -1) * (ob.a + 24 + m);
        for (i = 0; i < traffic.length; i++) {
            t = traffic[i];
            if (t.on && t.y > q.y - 70 && t.y < q.y + 150) busy |= t.fr < -0.3 ? 1 : t.fr > 0.3 ? 4 : 2;
        }
        if (busy) {
            for (i = 0; i < 3; i++) { d = LANES[i] * RW; if ((busy & (1 << i)) && Math.abs(d - o) < 36 + m) best = i; }
            if (best >= 0) {                               /* in the way: take the free lane nearest to where it wanted to be */
                for (i = 0, d = 1e9; i < 3; i++) if (!(busy & (1 << i)) && Math.abs(LANES[i] * RW - o) < d) { d = Math.abs(LANES[i] * RW - o); best = i; }
                o = LANES[best] * RW;
            }
        }
        return o;
    }
    function driveCrew(dt) {
        var i, q, gap, top, lim, want, wantGap, o, was, sum = 0, hunters = 0, running = state === 'run';
        for (i = 0; i < crew.length; i++) if (crew[i].on && crew[i].mode === 0) hunters++;
        for (i = 0; i < crew.length; i++) {
            q = crew[i];
            if (!q.on) {
                if (running && (q.joinY < 0 ? time > 1.5 : car.y > q.joinY)) {
                    q.on = true; q.y = car.y - 560; q.v = car.v; q.mode = 1; q.t = L.rest; q.snap = 0;   /* ready to attack when it is its turn */
                    road(q.y); q.off = q.side * 0.4 * RW; q.x = RX + q.off / RC;
                    if (q.joinY >= 0) banner(q.van ? 'The press van is here' : 'One more scooter');
                }
                continue;
            }
            gap = car.y - q.y;
            road(q.y); top = L.top * SPD[sectorOf(q.y)];
            q.close = 0;
            if (q.mode === 0) {
                if (gap < BAND + 60) q.t += dt;
                lim = q.t < L.sprint[1] ? L.sprint[0] : L.chase;
                if (gap > BAND + 50) lim = Math.max(lim, 1.12);
                wantGap = q.gap;
                if (running && car.hidden <= 0) q.close = clamp(1 - (Math.abs(gap) - 50) / (q.R - 50), 0, 1);
                if (q.close > 0.3) q.snap += dt;
                if (q.snap >= L.snap || q.t > L.sprint[1] + 7) { q.mode = 1; q.t = 0; q.snap = 0; }
            } else {
                q.t += dt; wantGap = BAND + q.gap * 0.5;
                lim = gap > wantGap + 30 ? 1.12 : 0.9;
                if (q.t > L.rest && car.hidden <= 0 && hunters < L.pack) { q.mode = 0; q.t = 0; hunters++; }
            }
            if (gap > 650) lim = 1.3;
            if (q.slip > 0) { q.slip -= dt; lim = 0.45; }
            if (state === 'caught') { wantGap = q.gap + 30; q.close = gap < 260 ? 1 : 0; }
            want = car.along + 1.8 * (gap - wantGap);
            if (state === 'won') want = Math.min(want, 3 * (GATE - 110 - i * 70 - q.y));   /* the barrier is down again */
            want = clamp(want, running ? top * 0.2 : 0, top * lim);
            q.v = toward(q.v, want, top * (want > q.v ? 0.9 : 1.5) * dt);
            q.y += q.v * RC * dt;
            road(q.y);
            /* sideways: beside the car when it attacks, in its own lane otherwise */
            if (q.mode === 0 && gap < 160) {
                o = q.van ? car.off * 0.5 : car.off + q.side * 48;
                if (!q.van && Math.abs(o) > RW - 14) o = car.off - q.side * 48;
            } else o = q.side * RW * (q.van ? 0.15 : 0.42);
            o = clamp(dodge(q, o), -(RW - 12), RW - 12);
            was = q.off; q.off = toward(q.off, o, 130 * dt);
            if (!q.van && Math.abs(gap) < 52 && Math.abs(q.off - car.off) < 30) q.off = car.off + (q.off >= car.off ? 30 : -30);
            q.x = RX + q.off / RC;
            q.rot = Math.atan(RSL) + clamp((q.off - was) / dt / 320, -0.4, 0.4) + (q.slip > 0 ? Math.sin(clock * 22) * 0.35 : 0);
            /* the camera: a flash now and then, faster when closer (a steady soft glow with reduced motion) */
            if (q.close > 0.05) {
                sum += q.close; q.fl -= dt;
                if (q.fl <= 0) { q.fl = 0.8 - 0.5 * q.close + Math.random() * 0.2; if (!CALM) q.glow = 1; }
            }
            if (CALM) q.glow += (q.close * 0.6 - q.glow) * Math.min(1, 4 * dt); else q.glow = Math.max(0, q.glow - 5 * dt);
        }
        if (!running) return;
        /* the exposure meter */
        if (sum > 0) {
            was = expo; o = L.fill * Math.min(sum, 1.5) * dt; expo += o; taken += o; calmT = 0;
            if (((expo * 8) | 0) > ((was * 8) | 0)) api.sfx('pop');   /* one more frame of the film is used up */
            if (expo >= 1) { expo = 1; state = 'caught'; endT = 0; whiteT = CALM ? 0 : 1; api.sfx('lose'); api.cat('sad'); }
        } else { calmT += dt; if (calmT > 0.8) expo = Math.max(0, expo - L.drain * dt); }
    }
    function slipNearest() {                               /* a near miss: a pursuer behind (an attacking one first, then the nearest) wobbles and drops back */
        var best = null, i, q, gap;
        for (i = 0; i < crew.length; i++) {
            q = crew[i]; gap = car.y - q.y;
            if (q.on && q.slip <= 0 && gap > -40 && gap < 300 && (!best || (q.mode === 0 && best.mode) || (q.mode === best.mode && q.y > best.y))) best = q;
        }
        if (!best) return;
        best.slip = 1.1; best.v *= 0.6; best.mode = 1; best.t = L.rest * 0.4; best.snap = 0;
        puffs(best.x, best.y, 5); toast('Whoa!', '#ffe45c', best.x, best.y + 34);
    }
    function loseSight() { for (var i = 0; i < crew.length; i++) if (crew[i].on) { crew[i].mode = 1; crew[i].t = 0; crew[i].snap = 0; } }
