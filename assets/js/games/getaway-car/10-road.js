
    /* ---------- the road: one ribbon, a centre line x(y) with a slope and a width, sampled every DS units ---------- */
    /* The road only ever runs "up" (y grows towards the border), so a bend is a change of slope dx/dy. Every piece
       eases the slope from one value to the next. A piece's length is at least K units per unit of slope change, which
       bounds how fast the car must turn: at top speed the tightest corner (K 350) needs about 70% of full steering. */
    var DS = 8, RN = 0, RCX = null, RM = null, RHW = null, RS = null;
    var START = 320, S1 = 0, S2 = 0, GATE = 0, ENDY = 0;   /* where the car starts, the bridge, the coast and the border begin, the end */
    var SH = [34, 16, 30];                                 /* strip beside the road per sector (pavement, walkway, verge), then a wall */
    var RX = 0, RSL = 0, RW = 0, RC = 1;                   /* what road(y) found: centre x, slope, half width, cosine of the road's angle */

    function buildRoad() {
        var rnd = rng(L.seed), f = Math.pow(L.top / 370, 0.7), segs = [], y = 0, m = 0, end, r, a, s, m0;
        function go(len, m1) { len = Math.round(len / 16) * 16; segs.push(y, len, m, m1); y += len; m = m1; }
        function bend(m1, k) { var d = Math.abs(m1 - m); if (d > 0.02) go(Math.max(144, d * k * f), m1); }
        function pick(lo, hi, max) {                       /* a new slope lo..hi away, mostly back across the middle */
            var d = lo + rnd() * (hi - lo), sg = m > 0.08 ? -1 : m < -0.08 ? 1 : (rnd() < 0.5 ? -1 : 1);
            if (rnd() < 0.18 && Math.abs(m - sg * d) <= max) sg = -sg;
            return clamp(m + sg * d, -max, max);
        }
        /* 1: the night city, bends and a few sharp corners */
        go(912, 0);
        end = L.secs[0] * L.top * 0.9;
        while (y < end - 800) {
            r = rnd();
            if (r < 0.26) go(220 + rnd() * 260, m);
            else if (r < 0.66) bend(pick(0.3, 0.7, 0.5), 440);
            else if (r < 0.88) {                           /* a chicane */
                a = 0.26 + rnd() * 0.18; s = rnd() < 0.5 ? -1 : 1; m0 = m;
                bend(clamp(m0 + s * a, -0.5, 0.5), 440); bend(clamp(m0 - s * a, -0.5, 0.5), 440); bend(m0 * 0.5, 440);
            } else {                                       /* a sharp corner: swing out, then turn across */
                s = m >= 0 ? 1 : -1;
                bend(s * 0.5, 480); go(160, m); bend(-s * 0.5, 400); go(176, m);
            }
        }
        bend(0, 500); go(Math.max(320, end - y), 0); S1 = y;
        /* 2: the long bridge, wide sweeping bends */
        end = S1 + L.secs[1] * L.top * 0.9 * SPD[1];
        go(480, 0);
        while (y < end - 1000) {
            if (rnd() < 0.3) go(300 + rnd() * 400, m);
            else bend(pick(0.25, 0.6, 0.42), 950);
        }
        bend(0, 800); go(Math.max(400, end - y), 0); S2 = y;
        /* 3: the coast road, tight corners */
        end = S2 + L.secs[2] * L.top * 0.9;
        go(448, 0);
        while (y < end - 1200) {
            r = rnd();
            if (r < 0.2) go(150 + rnd() * 200, m);
            else if (r < 0.6) bend(pick(0.5, 1.1, 0.6), 360);
            else if (r < 0.85) {                           /* a tight S */
                a = 0.4 + rnd() * 0.15; s = rnd() < 0.5 ? -1 : 1;
                bend(s * a, 360); bend(-s * a, 360); bend(s * a * 0.5, 360);
            } else {                                       /* the hairpin of this road: right across, twice */
                s = m >= 0 ? 1 : -1;
                bend(s * 0.6, 420); go(128, m); bend(-s * 0.6, 350); go(144, m); bend(s * 0.3, 360);
            }
        }
        bend(0, 450); go(Math.max(720, end - y), 0); GATE = y;
        go(1600, 0); ENDY = y;

        RN = Math.ceil(ENDY / DS) + 2;
        RCX = new Float32Array(RN); RM = new Float32Array(RN); RHW = new Float32Array(RN); RS = new Float32Array(RN);
        var i, k = 0, t, yy, hws = [L.hw, L.hw * 1.2, L.hw * 0.92], u;
        for (i = 0; i < RN; i++) {
            yy = i * DS;
            while (k < segs.length - 4 && yy >= segs[k] + segs[k + 1]) k += 4;
            t = clamp((yy - segs[k]) / segs[k + 1], 0, 1);
            RM[i] = segs[k + 2] + (segs[k + 3] - segs[k + 2]) * (0.5 - 0.5 * Math.cos(Math.PI * t));
            if (i) {
                RCX[i] = RCX[i - 1] + (RM[i - 1] + RM[i]) * 0.5 * DS;
                RS[i] = RS[i - 1] + DS * Math.sqrt(1 + RM[i] * RM[i]);
            }
            /* the width changes smoothly where two sectors meet */
            u = clamp((yy - (S1 - 160)) / 320, 0, 1); RHW[i] = hws[0] + (hws[1] - hws[0]) * u;
            u = clamp((yy - (S2 - 160)) / 320, 0, 1); RHW[i] += (hws[2] - hws[1]) * u;
        }
    }
    function road(y) {
        var t = y / DS, i = t <= 0 ? 0 : t >= RN - 1 ? RN - 2 : t | 0, u = clamp(t - i, 0, 1);
        RX = RCX[i] + (RCX[i + 1] - RCX[i]) * u;
        RSL = RM[i] + (RM[i + 1] - RM[i]) * u;
        RW = RHW[i] + (RHW[i + 1] - RHW[i]) * u;
        RC = 1 / Math.sqrt(1 + RSL * RSL);
    }
    function arcLen(y) { var t = clamp(y / DS, 0, RN - 2), i = t | 0; return RS[i] + (RS[i + 1] - RS[i]) * (t - i); }
    function sectorOf(y) { return y < S1 ? 0 : y < S2 ? 1 : 2; }
    function progress(y) { return clamp((y - START) / (GATE - START), 0, 1); }

    /* ---------- things on the road: stars, sunglasses, bolts, parked cars, cones, boards, rocks ---------- */
    /* Fair by construction: a standing thing closes at most half of one side, the next one is at least 560 units
       further on (1.3 seconds at the fastest), and in a bend it stands on the inside, so the middle and the outside
       (where a slide goes) stay free. The bridge has no standing things, only traffic (60-chase.js), and the coast
       has no traffic. */
    var objs = [], oLo = 0, NSTAR = 0, NITEM = 0;
    var SOLID = { pcar: 1, cone: 1, board: 1, rock: 1 };
    function placeThings() {
        var rnd = rng(L.seed + 77), spans = [[START + 520, S1 - 380], [S1 + 380, S2 - 520], [S2 + 420, GATE - 700]];
        function put(k, y, off, a, b) {
            road(y);
            var o = { k: k, y: y, x: RX + off / RC, off: off, a: a, b: b, on: true, near: false, fly: 0, vx: 0, vy: 0, rot: 0, spr: 0 };
            objs.push(o);
            return o;
        }
        function bendAt(y) { road(y + 110); var q = RSL; road(y - 110); return q - RSL; }
        function free(y, off) {                            /* no standing thing close to this spot */
            for (var j = 0; j < objs.length; j++) if (SOLID[objs[j].k] && Math.abs(objs[j].y - y) < 150 && Math.abs(objs[j].off - off) < 60) return false;
            return true;
        }
        var s, y, y1, w, bd, side, o0, o1, n, j, yh, lanes, fr, off, r;
        for (s = 0; s < 3; s++) {
            y = spans[s][0]; y1 = spans[s][1];
            lanes = s === 1 ? [-0.62, 0, 0.62] : [-0.5, 0, 0.5];
            while (y < y1) {
                road(y + 100); w = RW; bd = bendAt(y + 100);
                /* a string of stars: along the inside of a bend, or a line from one lane to another */
                if (Math.abs(bd) > 0.1) { o0 = o1 = (bd > 0 ? 1 : -1) * 0.45 * w; }
                else { o0 = lanes[(rnd() * 3) | 0] * w; o1 = rnd() < 0.5 ? o0 : lanes[(rnd() * 3) | 0] * w; }
                n = 4 + (rnd() < 0.4 ? 1 : 0);
                for (j = 0; j < n; j++) { put('star', y + j * 56, o0 + (o1 - o0) * j / (n - 1), 15, 15); NSTAR++; }
                /* then something standing on the road, on the other side of where the stars ended */
                yh = y + Math.max(330, L.hzGap * 0.55);
                if (s !== 1 && yh < y1) {
                    road(yh); w = RW; bd = bendAt(yh);
                    side = Math.abs(bd) > 0.1 ? (bd > 0 ? 1 : -1) : o1 > 8 ? -1 : o1 < -8 ? 1 : (rnd() < 0.5 ? -1 : 1);
                    r = rnd();
                    if (s === 0 && (Math.abs(bd) > 0.1 || r < 0.5)) {             /* one or two parked cars at the kerb */
                        n = 1 + (rnd() < 0.5 ? 1 : 0);
                        for (j = 0; j < n; j++) put('pcar', yh + j * 68, side * (w - 19), 15, 27).spr = (rnd() * 5) | 0;
                    } else if (s === 0) {                                          /* roadworks: cones close the side lane */
                        for (j = 0; j < 7; j++) put('cone', yh + j * 44, side * (w - 10 - Math.min(j, 4) * 0.11 * w), 8, 8);
                        put('board', yh + 250, side * (w - 30), 24, 8);
                    } else if (side < 0 && r < 0.5) {                              /* rocks fallen from the cliff */
                        for (j = 0; j < 3; j++) put('rock', yh + j * 34, -(w - 14 - j * 15 * (0.6 + rnd() * 0.6)), 13, 13).spr = j % 2;
                    } else {                                                       /* a board with two cones before it */
                        put('cone', yh - 130, side * (w - 9), 8, 8); put('cone', yh - 65, side * (w - 26), 8, 8);
                        put('board', yh, side * (w - 26), 24, 8);
                    }
                }
                y += Math.max(560, L.hzGap * (0.85 + rnd() * 0.4));
            }
            /* sunglasses and turbo bolts at fixed shares of the sector */
            fr = (L.shades > 1 ? [0.3, 0.72] : [0.52]).map(function (q) { return ['shades', q]; }).concat([['bolt', 0.2], ['bolt', 0.8]]);
            for (j = 0; j < fr.length; j++) {
                y = spans[s][0] + (y1 - spans[s][0]) * fr[j][1];
                road(y); off = lanes[(rnd() * 3) | 0] * RW * 0.8;
                while (!free(y, off)) y += 70;
                put(fr[j][0], y, off, 16, 16); NITEM++;
            }
        }
        objs.sort(function (p, q) { return p.y - q.y; });
    }
