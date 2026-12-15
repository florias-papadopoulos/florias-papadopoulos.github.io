
    /* ---------- drawing the stage: crowd floor, wristband lights, catwalk, the things on it, effects ---------- */
    var LX = [-CWH, -0.5, 0.5, CWH];
    function K(z) { return D / (z + D); }
    /* a piece of floor between two depths (given as k) and two x */
    function strip(ka, kb, xa, xb) {
        var ya = HOR + (GY - HOR) * ka, yb = HOR + (GY - HOR) * kb;
        g.beginPath();
        g.moveTo(CX + (xa - camX) * S0 * ka, ya); g.lineTo(CX + (xb - camX) * S0 * ka, ya);
        g.lineTo(CX + (xb - camX) * S0 * kb, yb); g.lineTo(CX + (xa - camX) * S0 * kb, yb);
        g.closePath(); g.fill();
    }
    function floorFill(e) {
        if (!floorGrad[e]) {
            var gr = g.createLinearGradient(0, HOR, 0, H);
            gr.addColorStop(0, ERAS[e].floor[0]); gr.addColorStop(1, ERAS[e].floor[1]);
            floorGrad[e] = gr;
        }
        return floorGrad[e];
    }
    /* calls fn(era, za, zb) for each stretch of one era in view: behind the gate just passed, up to the gate ahead,
       beyond it */
    function segments(fn, zFar) {
        var a = zNear, pg = prevGateZ - dist, gz = gate ? gate.wz - dist : 1e9;
        if (pg > a) { fn(prevEra, a, Math.min(pg, zFar)); a = pg; }
        if (gz < zFar) { if (gz > a) fn(curEra, a, gz); fn(gate.era, Math.max(a, gz), zFar); }
        else if (a < zFar) fn(curEra, a, zFar);
    }
    function floorSeg(e, za, zb) {
        var ya = HOR + (GY - HOR) * K(za), yb = zb >= 500 ? HOR : HOR + (GY - HOR) * K(zb);
        g.fillStyle = floorFill(e); g.fillRect(0, yb, W, Math.min(H, ya) - yb + 1);
    }
    function drawCrowd() {
        var i, c, z, k, x, y, s, E, m = dist % CROWD_Z, still = api.reducedMotion;
        for (i = 0; i < crowd.length; i++) {
            c = crowd[i];
            z = c.z - m; if (z < zNear - 0.5) z += CROWD_Z;
            k = D / (z + D); x = CX + (c.x - camX) * S0 * k;
            if (x < -4 || x > W + 4) continue;
            E = ERAS[eraAt(dist + z)];
            y = HOR + (GY - HOR) * k - (c.y + (still ? 0 : Math.sin(time * 2.4 - c.x * 0.5) * 0.1)) * S0 * k;
            s = Math.max(1.4, 0.1 * S0 * k);
            g.globalAlpha = (z > 50 ? (CROWD_Z - z) / 14 : 1) * (still ? 0.8 : 0.6 + 0.4 * Math.sin(time * 3 + c.ph));
            g.fillStyle = E.crowd[c.c % E.crowd.length];
            if (s > 3) {
                g.beginPath(); g.arc(x, y, s * 0.55, 0, TAU); g.fill();
                g.globalAlpha *= 0.22; g.beginPath(); g.arc(x, y, s * 1.2, 0, TAU); g.fill();
            } else g.fillRect(x - s / 2, y - s / 2, s, s);
        }
        g.globalAlpha = 1;
    }
    var ZW = 60;                                            /* the floor pattern is drawn up to here, plain beyond */
    function drawWalk() {
        var b0 = Math.floor((dist + zNear) / BAND), b1 = Math.floor((dist + ZW) / BAND), b, za, zb, ka, kb, E, l, z, k, s;
        E = ERAS[eraAt(dist + ZW)];
        g.fillStyle = 'rgba(0,0,0,.35)'; strip(K(zNear), K(800), -CWH - 0.34, CWH + 0.34);     /* a shadow along the edges */
        g.fillStyle = E.cat[1]; strip(K(ZW - 0.1), K(800), -CWH, CWH);
        for (b = b1; b >= b0; b--) {
            za = Math.max(zNear, b * BAND - dist); zb = Math.min(ZW, (b + 1) * BAND - dist);
            if (zb <= za) continue;
            E = ERAS[eraAt(b * BAND + 0.01)]; ka = K(za); kb = K(zb + 0.05);
            if (E.pat === 'check' && za < 34) {
                for (l = 0; l < 3; l++) { g.fillStyle = E.cat[(l + b) & 1]; strip(ka, kb, LX[l], LX[l + 1] + (l < 2 ? 0.01 : 0)); }
            } else {
                g.fillStyle = E.cat[E.pat === 'plank' ? 0 : b & 1]; strip(ka, kb, -CWH, CWH);
            }
            if (E.pat === 'plank' && za < 40) {             /* seams between the planks */
                g.fillStyle = E.cat[1];
                z = b * BAND - dist; if (z > zNear) strip(K(z), K(z + 0.09), -CWH, CWH);
                z += 1; if (z > zNear && z < ZW) strip(K(z), K(z + 0.09), -CWH, CWH);
                z -= 0.5; l = (b & 1) ? -0.5 : 0.5;         /* short seams along, so the planks look laid in turn */
                if (z > zNear) { strip(K(z - 0.5), K(z + 0.5), l - 0.02, l + 0.02); }
            } else if (E.pat === 'dots' && za < 30) {       /* sparkles in the floor */
                z = b * BAND - dist + 0.7;
                if (z > zNear) {
                    k = K(z); s = Math.max(1.5, 0.1 * S0 * k);
                    g.fillStyle = E.acc;
                    for (l = 0; l < 2; l++) {
                        starPath(g, CX + ((((b * 37 + l * 53) % 29) + 29) % 29 / 29 * 2.8 - 1.4 - camX) * S0 * k, HOR + (GY - HOR) * k, s, 4, 0.3, 0);
                        g.fill();
                    }
                }
            }
        }
    }
    function walkExtras(e, za, zb) {
        var E = ERAS[e], ka = K(za), kb = K(zb);
        if (E.pat === 'plaid') {
            g.fillStyle = 'rgba(60,25,5,.26)'; strip(ka, kb, -0.64, -0.36); strip(ka, kb, 0.36, 0.64);
            g.fillStyle = 'rgba(255,236,200,.32)'; strip(ka, kb, -1.2, -1.15); strip(ka, kb, 1.15, 1.2);
        }
        g.fillStyle = E.lane; strip(ka, kb, -0.52, -0.48); strip(ka, kb, 0.48, 0.52);
        g.fillStyle = E.rail; strip(ka, kb, -CWH - 0.15, -CWH); strip(ka, kb, CWH, CWH + 0.15);
    }
    /* the bulbs along both edges, lit in turn */
    function drawBulbs() {
        var b0 = Math.ceil((dist + zNear) / BAND), b1 = Math.floor((dist + 44) / BAND), b, z, k, r, y, E, t = api.reducedMotion ? 0 : Math.floor(time * 4);
        for (b = b1; b >= b0; b--) {
            z = b * BAND - dist; k = K(z); r = Math.max(1, 0.065 * S0 * k); y = HOR + (GY - HOR) * k - 0.04 * S0 * k;
            E = ERAS[eraAt(b * BAND + 0.01)];
            g.globalAlpha = (b + t) & 1 ? 1 : 0.4; g.fillStyle = E.bulb;
            g.beginPath();
            g.arc(CX + (-CWH - 0.075 - camX) * S0 * k, y, r, 0, TAU);
            g.arc(CX + (CWH + 0.075 - camX) * S0 * k, y, r, 0, TAU);
            g.fill();
        }
        g.globalAlpha = 1;
    }

    function putSprite(q, x, y, s) { g.drawImage(q.c, x - q.w / 2 * s, y - (q.h - q.m) * s, q.w * s, q.h * s); }
    function drawRow(o, k, alpha) {
        var sp = sprites(o.era), s = S0 * k, y = HOR + (GY - HOR) * k, l, c, x;
        for (l = 0; l < 3; l++) {
            c = cellOf(o, l);
            if (!c) continue;
            x = CX + (l - 1 - camX) * s;
            if (s > 14) {
                g.globalAlpha = alpha * 0.3; g.fillStyle = '#000';
                g.beginPath(); g.ellipse(x, y, s * 0.47, s * 0.1, 0, 0, TAU); g.fill();
            }
            g.globalAlpha = alpha;
            putSprite(c === 2 ? sp.block : sp.low, x, y, s);
        }
        if (o.hi) { g.globalAlpha = alpha; putSprite(sp.high, CX - camX * s, y, s); }
    }
    function drawBead(o, k, alpha) {
        var E = ERAS[o.era], s = S0 * k, x = CX + (o.x - camX) * s, yg = HOR + (GY - HOR) * k,
            y = yg - (o.y + (api.reducedMotion ? 0 : Math.sin(time * 4 + o.wz) * 0.04)) * s, r = Math.max(1.6, 0.15 * s);
        if (r > 3.2) {
            g.globalAlpha = alpha * 0.22; g.fillStyle = '#000';
            g.beginPath(); g.ellipse(x, yg, r, r * 0.3, 0, 0, TAU); g.fill();
        }
        g.globalAlpha = alpha;
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = E.bead[o.ci]; g.fill();
        if (r > 2.2) { g.lineWidth = Math.max(1, r * 0.2); g.strokeStyle = E.dark ? '#f4f4fa' : '#20202a'; g.stroke(); }
        if (r > 4.5) {
            g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(x, y, r * 0.2, 0, TAU); g.fill();
            g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x - r * 0.34, y - r * 0.34, r * 0.24, 0, TAU); g.fill();
        }
    }
    function drawStar(o, k, alpha) {
        var s = S0 * k, x = CX + (o.x - camX) * s, y = HOR + (GY - HOR) * k - (o.y + (api.reducedMotion ? 0 : Math.sin(time * 3) * 0.08)) * s;
        g.globalAlpha = alpha * 0.35; g.fillStyle = '#fff6b0';
        g.beginPath(); g.arc(x, y, s * (0.5 + 0.06 * Math.sin(time * 6)), 0, TAU); g.fill();
        g.globalAlpha = alpha;
        g.save(); g.translate(x, y); g.rotate(api.reducedMotion ? 0 : Math.sin(time * 2.4) * 0.3);
        g.drawImage(starSprite.c, -starSprite.w / 2 * s, -starSprite.h / 2 * s, starSprite.w * s, starSprite.h * s);
        g.restore();
    }
    /* an era gate: a white line across the catwalk and a tall light on each side, in the colour of the era it opens */
    function drawGate(o, z, k, alpha) {
        var E = ERAS[o.era], s = S0 * k, y = HOR + (GY - HOR) * k, i, x;
        g.globalAlpha = alpha * 0.9; g.fillStyle = '#ffffff';
        strip(k, K(z + 0.45), -CWH, CWH);
        for (i = -1; i <= 1; i += 2) {
            x = CX + (i * (CWH + 0.075) - camX) * s;
            g.fillStyle = E.chip; g.fillRect(x - 0.07 * s, y - 2.5 * s, 0.14 * s, 2.5 * s);
            g.fillStyle = '#ffffff'; g.fillRect(x - 0.022 * s, y - 2.5 * s, 0.044 * s, 2.5 * s);
            g.fillStyle = E.chip; g.beginPath(); g.arc(x, y - 2.5 * s, 0.14 * s, 0, TAU); g.fill();
        }
    }
    function drawThings() {
        var i, o, z, k, alpha, petDone = false;
        for (i = things.length - 1; i >= 0; i--) {
            o = things[i]; z = o.wz - dist;
            if (z > ZGEN) continue;
            if (!petDone && z <= 0) { drawPetAll(); petDone = true; }
            if (z < zNear - 0.4) break;
            if (o.got) continue;
            k = D / (z + D);
            alpha = z > ZFADE ? (ZGEN - z) / (ZGEN - ZFADE) : z < -0.6 ? Math.max(0, 1 + (z + 0.6) / 1.1) : 1;
            if (alpha <= 0) continue;
            if (o.t === T_ROW) drawRow(o, k, alpha);
            else if (o.t === T_BEAD) drawBead(o, k, alpha);
            else if (o.t === T_STAR) drawStar(o, k, alpha);
            else drawGate(o, z, k, alpha);
        }
        if (!petDone) drawPetAll();
        g.globalAlpha = 1;
    }
    function drawFx() {
        var i, p, a, t;
        for (i = 0; i < parts.length; i++) {
            p = parts[i];
            if (!p.on) continue;
            a = 1 - p.t / p.life;
            g.globalAlpha = Math.min(1, a * 1.6); g.fillStyle = p.col;
            if (p.st) { starPath(g, p.x, p.y, p.r * 1.7, 4, 0.3, p.t * 5); g.fill(); }
            else { g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); }
        }
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        for (i = 0; i < texts.length; i++) {
            t = texts[i];
            if (!t.on) continue;
            g.globalAlpha = Math.min(1, (1.1 - t.t) * 3);
            g.font = '800 ' + (W < 500 ? 17 : 20) + 'px ' + FONT;
            g.lineWidth = 4; g.strokeStyle = 'rgba(16,16,28,.85)'; g.strokeText(t.s, clamp(t.x, 70, W - 70), t.y);
            g.fillStyle = t.col; g.fillText(t.s, clamp(t.x, 70, W - 70), t.y);
        }
        g.globalAlpha = 1;
    }
    function draw() {
        if (!W) return;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (shake > 0 && !api.reducedMotion) g.translate(Math.sin(time * 71) * 5 * shake / 0.3, Math.cos(time * 53) * 3 * shake / 0.3);
        g.globalAlpha = 1;
        g.drawImage(bd[0], 0, 0, W, HOR + 1);
        if (skyT > 0 && gate) { g.globalAlpha = skyT; g.drawImage(bd[1], 0, 0, W, HOR + 1); g.globalAlpha = 1; }
        drawBeams(curEra, 1 - (gate ? skyT : 0));
        if (skyT > 0 && gate) drawBeams(gate.era, skyT);
        segments(floorSeg, 1000);
        drawCrowd();
        drawWalk();
        segments(walkExtras, ZW);
        drawBulbs();
        drawThings();
        drawFx();
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawHud();
        drawBanner();
    }
