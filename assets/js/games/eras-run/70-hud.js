
    /* ---------- the HUD (a dark band at the top of the play area), the era banner and the bracelet that flies up ---------- */
    var HUD_H = 80, PAD = 10;
    function hudHeart(x, y, s, col) {
        g.fillStyle = col; g.beginPath(); g.moveTo(x, y + s * 0.9);
        g.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.8, y - s * 1.3, x, y - s * 0.5);
        g.bezierCurveTo(x + s * 0.8, y - s * 1.3, x + s * 1.6, y - s * 0.1, x, y + s * 0.9); g.fill();
    }
    function beadGap() { return Math.min(17, (hudW - PAD * 2 - 64) / (STRING - 1)); }
    function braceletMax() { return Math.max(4, Math.floor((hudW - PAD * 2 - 96) / 15)); }
    function braceletX(j) {                                 /* where bracelet number j sits in its row */
        var first = Math.max(0, bracelets.length - braceletMax());
        return hudX + PAD + 7 + (j - first) * 15;
    }
    function drawBracelet(x, y, r, col) {
        g.lineWidth = r * 0.56; g.strokeStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y - r, r * 0.3, 0, TAU); g.fill();
    }
    function drawHud() {
        var E = ERAS[curEra], x0 = hudX, i, x, n = bracelets.length - (cele > 0 ? 1 : 0), sp = beadGap(), first, lap = Math.floor(eraN / NERA), name;
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(14,14,24,.62)'; g.fillRect(x0, 0, hudW, HUD_H);
        g.fillStyle = E.chip; g.fillRect(x0, HUD_H - 3, hudW, 3);
        /* lives, and the era on the right */
        for (i = 0; i < L.lives; i++) hudHeart(x0 + PAD + 9 + i * 22, 17, 8, i < lives ? '#ff6b81' : 'rgba(255,255,255,.22)');
        name = E.name + (lap ? ' (lap ' + (lap + 1) + ')' : '');
        g.textBaseline = 'middle'; g.textAlign = 'right'; g.fillStyle = '#ffffff';
        g.font = '700 ' + (name.length > 22 && hudW < 420 ? 12 : 14) + 'px ' + FONT;
        g.fillText(name, x0 + hudW - PAD, 17);
        /* the string with its 13 places */
        g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x0 + PAD, 42); g.lineTo(x0 + PAD + 12 + (STRING - 1) * sp, 42); g.stroke();
        for (i = 0; i < STRING; i++) {
            x = x0 + PAD + 6 + i * sp;
            g.beginPath(); g.arc(x, 42, 5.5, 0, TAU);
            if (i < beads) { g.fillStyle = beadCols[i]; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke(); }
            else { g.fillStyle = 'rgba(14,14,24,.9)'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,.38)'; g.stroke(); }
        }
        /* the multiplier */
        g.textAlign = 'right'; g.fillStyle = mult > 1 ? E.chip : 'rgba(255,255,255,.75)';
        g.font = '800 ' + (popT > 0 ? 22 : 18) + 'px ' + FONT;
        g.fillText('x' + mult, x0 + hudW - PAD, 42);
        /* the bracelets made, each in the colour of its era */
        first = Math.max(0, n - braceletMax() + (cele > 0 ? 1 : 0));
        for (i = first; i < n; i++) drawBracelet(braceletX(i), 64, 5, ERAS[bracelets[i]].chip);
        g.textAlign = 'right'; g.font = '600 12px ' + FONT; g.fillStyle = 'rgba(255,255,255,.85)';
        g.fillText(n === 1 ? '1 bracelet' : n + ' bracelets', x0 + hudW - PAD, 64);
        if (!n && cele <= 0) { g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText('13 beads make one', x0 + PAD, 64); }
        if (star > 0) {                                     /* how long the star still lasts */
            g.fillStyle = '#ffd23f'; g.fillRect(x0, HUD_H, hudW * star / STAR_T, 3);
        }
        if (cele > 0) drawCele();
    }
    /* thirteen beads circle the pet, then fly up to the bracelet's place */
    function drawCele() {
        var t = 1 - cele, px = petSX(), py = GY - (pet.y + 0.4) * S0, tx = braceletX(bracelets.length - 1), ty = 64, u, cx, cy, r, i, a;
        if (t < 0.5) { u = t / 0.5; cx = px; cy = py; r = S0 * (0.2 + 0.42 * u); }
        else { u = (t - 0.5) / 0.5; u = u * u * (3 - 2 * u); cx = lerp(px, tx, u); cy = lerp(py, ty, u); r = lerp(S0 * 0.62, 5, u); }
        for (i = 0; i < STRING; i++) {
            a = i / STRING * TAU + (api.reducedMotion ? 0 : t * 5);
            g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.max(1.6, Math.min(5.5, r * 0.2)), 0, TAU);
            g.fillStyle = celeCols[i]; g.fill();
            g.lineWidth = 1; g.strokeStyle = 'rgba(20,20,30,.8)'; g.stroke();
        }
    }
    function fitText(s, weight, size, maxW) {
        g.font = weight + ' ' + size + 'px ' + FONT;
        var w = g.measureText(s).width;
        if (w > maxW) { size = Math.max(13, Math.floor(size * maxW / w)); g.font = weight + ' ' + size + 'px ' + FONT; }
        return size;
    }
    function drawBanner() {
        var E = ERAS[curEra], y = HUD_H + Math.max(30, (HOR - HUD_H) * 0.5), a, t, size, w;
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        if (bannerT > 0) {
            t = BANNER_T - bannerT; a = Math.min(1, t / 0.25) * Math.min(1, bannerT / 0.45);
            g.globalAlpha = a;
            size = fitText(E.name, '800', W < 500 ? 34 : 46, W - 28);
            if (!api.reducedMotion) y += (1 - Math.min(1, t / 0.25)) * 10;
            g.lineWidth = Math.max(4, size * 0.16); g.strokeStyle = 'rgba(16,16,28,.85)'; g.strokeText(E.name, CX, y);
            g.fillStyle = '#ffffff'; g.fillText(E.name, CX, y);
            w = Math.min(W - 40, g.measureText(E.name).width);
            g.fillStyle = 'rgba(16,16,28,.85)'; g.fillRect(CX - w / 2 - 2, y + size * 0.66 - 2, w + 4, 8);
            g.fillStyle = E.chip; g.fillRect(CX - w / 2, y + size * 0.66, w, 4);
            g.font = '700 12px ' + FONT;
            g.lineWidth = 3; g.strokeText('ERA ' + (curEra + 1) + ' OF ' + NERA, CX, y - size * 0.78);
            g.fillStyle = '#ffffff'; g.fillText('ERA ' + (curEra + 1) + ' OF ' + NERA, CX, y - size * 0.78);
        } else if (tipT > 0) {
            g.globalAlpha = Math.min(1, tipT / 0.4, (2.6 - tipT) / 0.2);
            fitText(tipText, '800', W < 500 ? 20 : 24, W - 28);
            g.lineWidth = 5; g.strokeStyle = 'rgba(16,16,28,.85)'; g.strokeText(tipText, CX, y);
            g.fillStyle = '#ffffff'; g.fillText(tipText, CX, y);
        }
        g.globalAlpha = 1;
    }
