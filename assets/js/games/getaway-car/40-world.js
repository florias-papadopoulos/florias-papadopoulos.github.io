
    /* ---------- drawing the world: ground, road and lights, only what is on screen ---------- */
    /* The world is drawn under one transform: a world point (x, y) is drawn at (x, -y), so "up" on screen is ahead. */
    var CARY = 0.72;                                       /* the car sits this far down the screen (lower on a phone held sideways, fit()) */
    var camX = 0, camY = START, K = 1, OX = 0, OY = 0;     /* camera, device pixels per world unit, where world (0, 0) lands */
    var vb = 0, vt = 0, vl = 0, vr = 0, dawn = 0, shakeT = 0;   /* the visible world, how far the sunrise is */
    var ST = 16, EN = 0, EY = new Float32Array(200), EL = new Float32Array(200), ER = new Float32Array(200),
        EC = new Float32Array(200), EK = new Float32Array(200);   /* the road every ST units up the screen */
    function world() { g.setTransform(K, 0, 0, K, OX, OY); }
    function at(x, y, rot) { var c = Math.cos(rot) * K, s = Math.sin(rot) * K; g.setTransform(c, s, -s, c, OX + x * K, OY - y * K); }
    function img(s, x, y) { g.drawImage(s, x - s.uw / 2, -y - s.uh / 2, s.uw, s.uh); }
    function imgK(s, x, y, k) { g.drawImage(s, x - s.uw * k / 2, -y - s.uh * k / 2, s.uw * k, s.uh * k); }
    function glowOn() { g.globalCompositeOperation = 'lighter'; }
    function glowOff() { g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }

    function setView() {
        var z = zoom * zf, y, sx = 0, sy = 0;
        if (shakeT > 0 && !CALM) { sx = (Math.random() - 0.5) * 10 * shakeT; sy = (Math.random() - 0.5) * 10 * shakeT; }
        K = z * dpr; OX = (W / 2 + sx) * dpr - camX * K; OY = (H * CARY + sy) * dpr + camY * K;
        vb = camY - H * (1 - CARY) / z - 10; vt = camY + H * CARY / z + 10; vl = camX - W / 2 / z - 10; vr = camX + W / 2 / z + 10;
        EN = 0;
        for (y = Math.floor(vb / ST) * ST; y <= vt + ST && EN < 200; y += ST) {
            road(y);
            EY[EN] = y; EC[EN] = RX; EK[EN] = 1 / RC; EL[EN] = RX - RW / RC; ER[EN] = RX + RW / RC; EN++;
        }
        dawn = dawnAt(camY + 150);
    }
    /* the road as a shape, widened by extra on both sides */
    function ribbon(ia, ib, extra) {
        var i;
        g.beginPath();
        for (i = ia; i <= ib; i++) g.lineTo(EL[i] - extra * EK[i], -EY[i]);
        for (i = ib; i >= ia; i--) g.lineTo(ER[i] + extra * EK[i], -EY[i]);
        g.closePath();
    }
    /* a line along the road: fr -1 the left edge, 0 the middle, 1 the right edge, extra further out */
    function along(ia, ib, fr, extra) {
        var i, sg = fr < 0 ? -1 : 1;
        g.beginPath();
        for (i = ia; i <= ib; i++) g.lineTo(EC[i] + fr * (ER[i] - EC[i]) + sg * extra * EK[i], -EY[i]);
    }
    function dashes(ia, a, b) { g.setLineDash([a, b]); g.lineDashOffset = arcLen(EY[ia]) % (a + b); }
    function solid() { g.setLineDash([]); }
    function ground(ia, ib, col, tex) {
        var top = -EY[ib], h = EY[ib] - EY[ia] + 1;
        g.fillStyle = col; g.fillRect(vl, top, vr - vl, h);
        if (tex) { g.fillStyle = tex; g.fillRect(vl, top, vr - vl, h); }
    }
    function markings(ia, ib, lanes, lineCol, dashCol) {
        g.lineWidth = 3; g.strokeStyle = lineCol;
        along(ia, ib, -1, -6); g.stroke(); along(ia, ib, 1, -6); g.stroke();
        g.strokeStyle = dashCol; dashes(ia, 30, 38);
        if (lanes === 3) { along(ia, ib, -0.31, 0); g.stroke(); along(ia, ib, 0.31, 0); g.stroke(); }
        else { along(ia, ib, 0, 0); g.stroke(); }
        solid();
    }

    function drawCity(ia, ib) {
        ground(ia, ib, '#181b2b', texCity);
        if (EY[ib] === S1) { g.fillStyle = '#5b6076'; g.fillRect(vl, -S1, vr - vl, 12); }     /* the quay where the land ends */
        ribbon(ia, ib, SH[0]); g.fillStyle = '#3a3e57'; g.fill();                              /* pavement */
        ribbon(ia, ib, 0); g.fillStyle = '#2b2e44'; g.fill(); g.fillStyle = texWet; g.fill();
        g.lineWidth = 3.5; g.strokeStyle = '#8f97b8';                                          /* kerbs */
        along(ia, ib, -1, 0); g.stroke(); along(ia, ib, 1, 0); g.stroke();
        markings(ia, ib, 2, 'rgba(236,232,214,.6)', 'rgba(255,224,130,.85)');
    }
    function drawBridge(ia, ib) {
        var i, p;
        ground(ia, ib, '#0a1630', texSea);
        g.fillStyle = '#262c3d';
        for (i = 0; i < piers.length; i++) { p = piers[i]; if (p.y > vb - 40 && p.y < vt + 40) g.fillRect(p.x - p.w, -p.y - 28, p.w * 2, 56); }
        ribbon(ia, ib, SH[1]); g.fillStyle = '#4b5165'; g.fill();                              /* walkways */
        g.lineWidth = 3; g.strokeStyle = '#b9c1d2';                                            /* railings and their posts */
        along(ia, ib, -1, SH[1] - 1.5); g.stroke(); along(ia, ib, 1, SH[1] - 1.5); g.stroke();
        g.lineWidth = 6; g.strokeStyle = '#7d8597'; dashes(ia, 3, 37);
        along(ia, ib, -1, SH[1] - 3); g.stroke(); along(ia, ib, 1, SH[1] - 3); g.stroke(); solid();
        ribbon(ia, ib, 0); g.fillStyle = '#2c3142'; g.fill(); g.fillStyle = texWet; g.fill();
        markings(ia, ib, 3, 'rgba(240,240,236,.75)', 'rgba(240,240,236,.7)');
    }
    function drawCoast(ia, ib) {
        var d = DAWN[Math.round(dawn * 16)], i, far = vr + 20;
        ground(ia, ib, d.land, texLand);
        g.beginPath();                                                                         /* sand from the road to the right */
        for (i = ia; i <= ib; i++) g.lineTo(EC[i], -EY[i]);
        g.lineTo(far, -EY[ib]); g.lineTo(far, -EY[ia]); g.closePath();
        g.fillStyle = d.sand; g.fill();
        g.beginPath();                                                                         /* the sea */
        for (i = ia; i <= ib; i++) g.lineTo(ER[i] + shoreOff(EY[i]), -EY[i]);
        g.lineTo(far, -EY[ib]); g.lineTo(far, -EY[ia]); g.closePath();
        g.fillStyle = d.sea; g.fill(); g.fillStyle = texSea; g.fill();
        g.beginPath();                                                                         /* foam on the shore, breathing */
        for (i = ia; i <= ib; i++) g.lineTo(ER[i] + shoreOff(EY[i]) + (CALM ? 0 : 2.5 * Math.sin(clock * 1.3 + EY[i] * 0.02)), -EY[i]);
        g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,.14)'; g.stroke();
        g.lineWidth = 2.2; g.strokeStyle = 'rgba(255,255,255,.4)'; g.stroke();
        if (EY[ia] === S2) { g.fillStyle = d.sand; g.fillRect(vl, -S2 - 16, vr - vl, 17); }    /* the beach where the bridge lands */
        ribbon(ia, ib, SH[2]); g.fillStyle = d.verge; g.fill();
        g.lineWidth = 16; g.strokeStyle = d.cliff; along(ia, ib, -1, SH[2] + 7); g.stroke();   /* the cliff wall on the left */
        g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.16)'; along(ia, ib, -1, SH[2]); g.stroke();
        g.lineWidth = 6; g.strokeStyle = '#6f7686'; dashes(ia, 3, 23);                         /* the guard rail on the sea side */
        along(ia, ib, 1, SH[2] - 3); g.stroke(); solid();
        g.lineWidth = 2.4; g.strokeStyle = '#c3c9d6'; along(ia, ib, 1, SH[2] - 3); g.stroke();
        ribbon(ia, ib, 0); g.fillStyle = d.road; g.fill();
        g.globalAlpha = 1 - dawn * 0.7; g.fillStyle = texWet; g.fill(); g.globalAlpha = 1;
        markings(ia, ib, 2, 'rgba(240,240,236,.7)', 'rgba(255,224,130,.85)');
        if (GATE > vb && GATE < vt + 60) {                                                     /* the stop line before the barrier */
            road(GATE - 44); g.fillStyle = 'rgba(240,240,236,.8)'; g.fillRect(RX - RW + 8, -(GATE - 44) - 4, RW * 2 - 16, 8);
        }
    }
    function drawGround() {
        var lim = [-1e9, S1, S2, 1e9], s, ia, ib;
        world();
        for (s = 0; s < 3; s++) {
            if (lim[s] >= EY[EN - 1] || lim[s + 1] <= EY[0]) continue;
            ia = lim[s] <= EY[0] ? 0 : Math.round((lim[s] - EY[0]) / ST);
            ib = lim[s + 1] >= EY[EN - 1] ? EN - 1 : Math.round((lim[s + 1] - EY[0]) / ST);
            if (ib > ia) (s === 0 ? drawCity : s === 1 ? drawBridge : drawCoast)(ia, ib);
        }
        /* the joints where the bridge begins and ends */
        g.fillStyle = '#14161f';
        if (S1 > vb && S1 < vt) { road(S1); g.fillRect(RX - RW - SH[0], -S1 - 3, (RW + SH[0]) * 2, 6); }
        if (S2 > vb && S2 < vt) { road(S2); g.fillRect(RX - RW - SH[2], -S2 - 3, (RW + SH[2]) * 2, 6); }
    }

    /* light on the ground: pools under the lamps, the neon signs mirrored on the wet road */
    function drawPools() {
        var i, o, s, fade = 1 - dawn * 0.85;
        while (lLo < lit.length && lit[lLo].y < vb - 220) lLo++;
        glowOn();
        for (i = lLo; i < lit.length && (o = lit[i]).y < vt + 220; i++) {
            if (o.t === 0) {
                if (o.px + 140 < vl || o.px - 140 > vr) continue;
                g.globalAlpha = o.y > S2 ? fade : 1;
                img(o.cool ? sprPoolCool : sprPoolWarm, o.px, o.y);
            } else if (o.rx + 100 > vl && o.rx - 100 < vr) {
                g.globalAlpha = 1; s = sprNeonGlow[o.c];
                g.drawImage(s, o.rx - 95, -o.y - 46, 190, 92);
            }
        }
        glowOff();
    }
    function drawDeco() {
        var i, o, hi;
        while (dLo < deco.length && deco[dLo].y < vb) dLo++;
        for (hi = dLo; hi < deco.length && deco[hi].y < vt + 240; hi++) { /* count */ }
        for (i = hi - 1; i >= dLo; i--) {                  /* far ones first, so a nearer house covers the one behind */
            o = deco[i];
            if (o.x < vr && o.x + o.s.uw > vl && o.y - o.s.uh < vt) g.drawImage(o.s, o.x, -o.y, o.s.uw, o.s.uh);
        }
    }
    /* what stands above the road: lamp heads, neon boards, the bridge's beams and cables, the border gate */
    var gateOpen = 0;
    function drawOver() {
        var i, j, o, w, a, sd, blink = CALM ? 0.8 : 0.55 + 0.45 * Math.sin(clock * 2.4);
        for (i = lLo; i < lit.length && (o = lit[i]).y < vt + 60; i++) {
            if (o.x + 80 < vl || o.x - 80 > vr) continue;
            if (o.t === 0) {
                g.strokeStyle = '#11131c'; g.lineWidth = 3;
                g.beginPath(); g.moveTo(o.x, -o.y); g.lineTo(o.x - o.side * 24, -o.y); g.stroke();
                g.fillStyle = '#11131c'; g.fillRect(o.x - 3, -o.y - 3, 6, 6);
                g.globalAlpha = o.y > S2 ? 1 - dawn * 0.6 : 1; img(sprLampHead, o.x - o.side * 24, o.y); g.globalAlpha = 1;
            } else {
                img(sprNeon[o.n], o.x, o.y);
                glowOn(); g.globalAlpha = CALM ? 0.5 : 0.42 + 0.1 * Math.sin(clock * 3 + o.y); imgK(sprNeonGlow[o.c], o.x, o.y, 1.1); glowOff();
            }
        }
        for (i = 0; i < over.length; i++) {
            o = over[i];
            if (o.y < vb - 80 || o.y > vt + 720) continue;
            w = o.b - o.a;
            if (o.t === 'beam') {
                g.strokeStyle = 'rgba(205,210,225,.3)'; g.lineWidth = 1.3; g.beginPath();      /* the cables fan out along the deck */
                for (j = 1; j <= 6; j++) for (sd = -1; sd <= 1; sd += 2) {
                    road(o.y + j * 110 * sd); a = RW / RC + SH[1] - 2;
                    g.moveTo(o.a - 6, -o.y); g.lineTo(RX - a, -(o.y + j * 110 * sd)); g.moveTo(o.b + 6, -o.y); g.lineTo(RX + a, -(o.y + j * 110 * sd));
                }
                g.stroke();
                g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(o.a, -o.y + 4, w, 18);
                g.fillStyle = '#a8453a'; g.fillRect(o.a - 4, -o.y - 9, w + 8, 18);
                g.fillStyle = '#c95a4c'; g.fillRect(o.a - 4, -o.y - 9, w + 8, 4);
                glowOn(); g.globalAlpha = blink; imgK(sprTail, o.a - 14, o.y, 1.5); imgK(sprTail, o.b + 14, o.y, 1.5); glowOff();
            } else {
                /* the barrier turns away as the car comes, then the roof with its word */
                at(o.a + 12, GATE - 34, -gateOpen * 1.5);
                g.fillStyle = '#f4f1ea'; g.fillRect(0, -3.5, w - 26, 7);
                g.fillStyle = '#e0453f'; for (j = 10; j < w - 34; j += 28) g.fillRect(j, -3.5, 14, 7);
                g.fillStyle = '#3a3d48'; disc(g, 0, 0, 6); g.fill();
                world();
                g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(o.a, -GATE + 16, w, 14);
                g.fillStyle = '#d9d3c4'; g.fillRect(o.a - 10, -GATE - 22, w + 20, 40);
                g.fillStyle = '#c6453e'; g.fillRect(o.a - 10, -GATE + 12, w + 20, 6); g.fillRect(o.a - 10, -GATE - 22, w + 20, 6);
                g.fillStyle = '#2b2f3a'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
                g.fillText('BORDER', (o.a + o.b) / 2, -GATE - 2);
                g.fillStyle = gateOpen > 0.5 ? '#5fe08a' : '#ff5a4a'; disc(g, o.a + 4, -GATE + 26, 4.5); g.fill(); disc(g, o.b - 4, -GATE + 26, 4.5); g.fill();
            }
        }
        if (lighthouse && lighthouse.y > vb - 380 && lighthouse.y < vt + 380 && dawn < 0.9) {
            at(lighthouse.x, lighthouse.y, CALM ? 0.9 : clock * 0.8);
            glowOn(); g.globalAlpha = 1 - dawn;
            g.drawImage(sprSweep, -sprSweep.uw / 2, -sprSweep.uh, sprSweep.uw, sprSweep.uh);
            glowOff(); world();
        }
    }
