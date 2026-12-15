
    /* ---------- the track: rows of hazards, bead lines, stars and era gates, made ahead of the pet ----------
       Everything on the catwalk is a "thing" at a world position wz (the pet is at dist), kept sorted by wz.
       A row has one cell per lane (0 free, 1 low: jump, 2 block: no way through) and may carry a high bar over the
       whole catwalk (hi: slide under it in any lane that is not blocked).

       Fairness, checked when a row is made:
       - a row never blocks all three lanes;
       - rows are at least gap seconds apart (LV.gap1 at top speed, never under 0.7 s, more than one jump of 0.54 s),
         so there is always time to land and act again; a slide can be cut short by a jump and a jump by a slide;
       - when the gap is under 1.05 s, every lane that was open in the row before has an open lane at most one step
         away in the new row, so nobody is asked to cross two lanes in a hurry.
       Hazards appear 66 lane widths ahead and are easy to tell apart from about 25 (a lane is then a quarter of its
       size at the pet): at the top speed of Hard (25 per second) that leaves a full second, on Easy more than 1.6 s.
       Tested with a bot that only reacts 0.45 s before each row: no hit in ten minutes on any difficulty. */
    function newThing(t, wz) {
        var o = pool.pop() || { t: 0, wz: 0, era: 0, c0: 0, c1: 0, c2: 0, hi: false, done: false, x: 0, y: 0, ci: 0, got: false };
        o.t = t; o.wz = wz; o.era = genEra; o.c0 = o.c1 = o.c2 = 0; o.hi = false; o.done = false; o.x = 0; o.y = 0; o.ci = 0; o.got = false;
        var i = things.length;
        things.push(o);
        while (i > 0 && things[i - 1].wz > wz) { things[i] = things[i - 1]; i--; }
        things[i] = o;
        return o;
    }
    /* fills cells with a pattern the difficulty allows after n eras; returns true for a row with a high bar */
    function pattern(n, c) {
        var w1 = 3, wl1 = n < 1 ? 1.6 : 0.7, wl3 = 2, wb2 = n >= L.two ? 2.4 : 0, wmix = n >= L.combo ? 1.8 : 0,
            wb2l = n > L.combo ? 1 : 0, whi = n >= L.slide ? 1.7 : 0, whib = n >= Math.max(L.slide, L.combo) ? 1 : 0;
        var r = Math.random() * (w1 + wl1 + wl3 + wb2 + wmix + wb2l + whi + whib);
        var a = Math.floor(Math.random() * 3), b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
        c[0] = c[1] = c[2] = 0;
        if ((r -= w1) < 0) { c[a] = 2; return false; }                                  /* one lane blocked */
        if ((r -= wl1) < 0) { c[a] = 1; return false; }                                 /* one low hazard */
        if ((r -= wl3) < 0) { c[0] = c[1] = c[2] = 1; return false; }                   /* low all across: jump */
        if ((r -= wb2) < 0) { c[a] = 2; c[b] = 2; return false; }                       /* two lanes blocked */
        if ((r -= wmix) < 0) { c[a] = 2; c[b] = 1; if (Math.random() < 0.4) c[3 - a - b] = 1; return false; }
        if ((r -= wb2l) < 0) { c[a] = 2; c[b] = 2; c[3 - a - b] = 1; return false; }    /* one lane left, with a jump */
        if ((r -= whi) < 0) return true;                                                /* a bar: slide */
        c[a] = 2; return true;                                                          /* a bar and a block */
    }
    function reach(was, now, gt) {
        if (!now) return false;
        if (gt >= 1.05) return true;
        if ((was & 1) && !(now & 3)) return false;
        if ((was & 4) && !(now & 6)) return false;
        return true;
    }
    function nextRow() {
        var p = clamp((cruise - L.v0) / (L.vmax - L.v0), 0, 1);
        var gmin = lerp(L.gap0[0], L.gap1[0], p), gmax = lerp(L.gap0[1], L.gap1[1], p);
        var gt = gmin + Math.random() * (gmax - gmin), c = cells, hi = false, pass = 0, tries = 0;
        do {
            hi = pattern(genN, c);
            pass = (c[0] !== 2 ? 1 : 0) | (c[1] !== 2 ? 2 : 0) | (c[2] !== 2 ? 4 : 0);
        } while (!reach(prevPass, pass, gt) && ++tries < 8);
        if (tries >= 8) { c[0] = c[1] = c[2] = 0; c[Math.floor(Math.random() * 3)] = 2; hi = false; pass = (c[0] !== 2 ? 1 : 0) | (c[1] !== 2 ? 2 : 0) | (c[2] !== 2 ? 4 : 0); }
        var gd = gt * cruise, wz = genZ + gd;
        var r = newThing(T_ROW, wz);
        r.c0 = c[0]; r.c1 = c[1]; r.c2 = c[2]; r.hi = hi;
        if (Math.random() < L.beads) beadLine(wz, gd, pass, hi);
        if (starLeft && Math.random() < 0.2) {
            starLeft = false;
            var s = newThing(T_STAR, wz - gd * 0.5);
            s.x = Math.floor(Math.random() * 3) - 1; s.y = 0.5;
        }
        prevPass = pass; genZ = wz;
    }
    /* beads for the row at wz: an arc over a low hazard, a line through a free cell or under a bar. The line stays in
       the lane of the line before when that lane is open, and bends over from it when it is not, so beads show a way */
    function beadLine(wz, gd, pass, hi) {
        var b = beadLane, c = cells, i, o, n, sp = 1.25 + cruise * 0.03, from = wz - gd + 1.4, old = beadLane - 1;
        if (!(pass & (1 << b)) || Math.random() < 0.3) {
            var opts = [];
            for (i = 0; i < 3; i++) if ((pass & (1 << i)) && Math.abs(i - beadLane) <= 1) opts.push(i);
            if (!opts.length) for (i = 0; i < 3; i++) if (pass & (1 << i)) opts.push(i);
            b = opts[Math.floor(Math.random() * opts.length)];
        }
        beadLane = b;
        if (!hi && c[b] === 1) {
            var half = cruise * AIR / 2, u;
            for (i = -2; i <= 2; i++) {
                u = i * 0.4;
                o = newThing(T_BEAD, wz + u * half); o.x = b - 1; o.y = 0.3 + 1.0 * (1 - u * u); o.ci = (i + 2) % 3;
            }
            return;
        }
        n = 4 + (Math.random() < 0.5 ? 1 : 0);
        for (i = 0; i < n; i++) {
            var z = wz + sp * (hi ? 1.5 : 0.6) - i * sp;
            if (z < from) break;
            o = newThing(T_BEAD, z); o.y = 0.3; o.ci = i % 3;
            o.x = lerp(b - 1, old, clamp((i - (n - 3)) / 2.5, 0, 1));
        }
    }
    function generate() {
        var guard = 0;
        while (genZ < dist + ZGEN && guard++ < 24) {
            if (!gate && eraClock + (genZ - dist) / cruise >= ERA_T) {
                /* the next era starts at a gate, with a calm stretch after it */
                var gz = Math.ceil((genZ + cruise * 0.75) / BAND) * BAND;
                genEra = (genEra + 1) % NERA; genN++;
                gate = newThing(T_GATE, gz);
                genZ = gz + cruise * 0.35; prevPass = 7; starLeft = Math.random() < L.star;
                sprites(genEra);
                bdEra[1] = genEra; buildBackdrop(bd[1], genEra);
                continue;
            }
            nextRow();
        }
    }
    function enterEra(o) {
        prevEra = curEra; prevGateZ = o.wz; curEra = o.era; eraN++; eraClock = 0; gate = null;
        var t = bd[0]; bd[0] = bd[1]; bd[1] = t;
        bdEra[0] = curEra; skyT = 0;
        bannerT = BANNER_T;
        api.sfx('point');
        confetti(curEra);
    }
