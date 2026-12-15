
    /* ---------- the rack: cards with one piece each, hanging from rails ----------
       a card: p (its piece), right (it belongs to the era on the sign), slot (its place in the grid), x, y (where it
       is drawn) and hx, hy (where it belongs), st (0 on the rack, 1 flying to the pet, 2 gone, 3 a wrong pick: out),
       up (face up), flip (0 to 1, turning over), shake and deal (seconds), key (its number key, 0 to 11) */
    var faces = [], backFace = null, rackFade = 1, missT = 0;
    function grid(n) {                                     /* columns, rows and card size for n cards */
        var best = 0, c, r, w, h, s;
        gap = wide ? 12 : 7; railH = wide ? 10 : 7;
        for (c = 2; c <= 6; c++) {
            r = Math.ceil(n / c);
            w = Math.min(150, (R.w - gap * (c - 1)) / c); h = (R.h - gap * (r - 1)) / r - railH;
            w = Math.min(w, h * 1.3); h = Math.min(h, w);
            s = Math.min(w, h * 1.15) * (n % c ? 0.94 : 1);    /* full rows look better; nearly as big: rather more columns */
            if (s > best * 0.97) { best = Math.max(best, s); cols = c; rows = r; cw = Math.floor(w); ch = Math.floor(h); }
        }
        gx0 = Math.round(R.x + (R.w - cols * cw - (cols - 1) * gap) / 2);
        gy0 = Math.round(R.y + (R.h - rows * (ch + railH) - (rows - 1) * gap) / 2 + railH);
    }
    function home(c) { c.hx = gx0 + (c.slot % cols) * (cw + gap); c.hy = gy0 + Math.floor(c.slot / cols) * (ch + gap + railH); }
    function layoutCards(snap) {
        if (!cards.length) return;
        grid(cards.length);
        for (var i = 0; i < cards.length; i++) { home(cards[i]); if (snap) { cards[i].x = cards[i].hx; cards[i].y = cards[i].hy; } }
        paintCards();
    }
    function paintCards() {                                /* the cards' pictures, once per deal and size */
        var i, sh, c, stripe = L.colour ? Math.max(5, Math.round(ch * 0.075)) : 0;
        for (i = 0; i < cards.length; i++) {
            sh = faces[i] = sheet(cw, ch, faces[i]); c = sh.g;
            rr(c, 1, 1, cw - 2, ch - 2, 9); c.fillStyle = '#f6f3ee'; c.fill();
            if (stripe) { c.save(); c.clip(); c.fillStyle = ERA[cards[i].p.era].c; c.fillRect(0, ch - 1 - stripe, cw, stripe); c.restore(); }
            rr(c, 1, 1, cw - 2, ch - 2, 9); c.strokeStyle = '#a79d8d'; c.lineWidth = 1.5; c.stroke();
            drawPiece(c, cards[i].p, cw / 2, (ch - stripe) / 2 + 1, cw - 14, ch - stripe - 14);
        }
        backFace = sheet(cw, ch, backFace); c = backFace.g;
        rr(c, 1, 1, cw - 2, ch - 2, 9); c.fillStyle = '#4f4463'; c.fill(); c.strokeStyle = '#8b7da6'; c.lineWidth = 1.5; c.stroke();
        rr(c, 6, 6, cw - 12, ch - 12, 6); c.strokeStyle = '#6b5e83'; c.lineWidth = 1.5; c.stroke();
        c.font = '800 ' + Math.round(ch * 0.5) + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = '#e4ddf0'; c.fillText('?', cw / 2, ch / 2 + 2);
    }
    function onRack(c) { return c.st === 0 || c.st === 3; }
    /* where a card is drawn: on a rolling rack every row slides (odd rows the other way) and wraps around */
    function shownX(c) {
        if (!twist.roll) return c.x;
        var t = cols * (cw + gap), dir = Math.floor(c.slot / cols) % 2 ? -1 : 1;
        return gx0 + (((c.x - gx0 + dir * rollOff) % t) + t) % t;
    }
    function cardAt(px, py) {                              /* the card under a point, or -1 */
        var t = cols * (cw + gap), i, c, x;
        if (twist.roll && (px < gx0 || px > gx0 + t - gap)) return -1;
        for (i = 0; i < cards.length; i++) {
            c = cards[i];
            if (c.st !== 0 || py < c.y || py > c.y + ch) continue;
            x = shownX(c);
            if ((px >= x && px <= x + cw) || (twist.roll && px >= x - t && px <= x - t + cw)) return i;
        }
        return -1;
    }
    function drawCards() {
        var i, c, x, t = cols * (cw + gap), r;
        if (!cards.length) return;
        /* rails */
        g.strokeStyle = '#8d8499'; g.lineWidth = 2;
        g.beginPath();
        for (r = 0; r < rows; r++) { var ry = gy0 + r * (ch + gap + railH) - railH + 1.5; g.moveTo(gx0 - 2, ry); g.lineTo(gx0 + t - gap + 2, ry); }
        g.stroke();
        if (twist.roll) { g.save(); g.beginPath(); g.rect(gx0 - 1, R.y - 2, t - gap + 2, R.h + 6); g.clip(); }
        for (i = 0; i < cards.length; i++) {
            c = cards[i];
            if (c.st === 2 || c.deal < 0) continue;
            x = shownX(c);
            drawCard(c, i, x);
            if (twist.roll && x + cw > gx0 + t - gap) drawCard(c, i, x - t);
        }
        if (twist.roll) g.restore();
    }
    function drawCard(c, i, x) {
        var k = ease(c.deal / 0.16), a = k * rackFade, y = c.y, s = 1, w, face;
        if (c.st === 1) {                                  /* flying to the pet */
            var f = ease(c.fly), tx = petX + (c.p.slot === 'head' ? 82 : c.p.slot === 'body' ? 54 : 74) * petS, ty = petY + (c.p.slot === 'head' ? 24 : c.p.slot === 'body' ? 50 : 76) * petS;
            x += (tx - cw / 2 - x) * f; y += (ty - ch / 2 - y) * f; s = 1 - 0.7 * f; a *= 1 - f;
        } else {
            if (!api.reducedMotion) y += (1 - k) * 14;
            if (c.shake > 0 && !api.reducedMotion) x += Math.sin(c.shake * 60) * 5 * (c.shake / 0.35);
            if (c.st === 3) a *= 0.4;
            /* the hook on the rail */
            g.globalAlpha = a; g.strokeStyle = '#8d8499'; g.lineWidth = 2;
            g.beginPath(); g.moveTo(x + cw / 2, y - railH + 1.5); g.lineTo(x + cw / 2, y + 2); g.stroke();
        }
        if (a <= 0.01) { g.globalAlpha = 1; return; }
        g.globalAlpha = a;
        w = c.up ? Math.abs(Math.cos(c.flip * TAU / 2)) : 1;
        face = c.up && c.flip >= 0.5 ? faces[i] : backFace;
        if (api.reducedMotion) { w = 1; face = c.up ? faces[i] : backFace; }
        g.drawImage(face.cv, x + cw / 2 - cw * w * s / 2, y + ch / 2 - ch * s / 2, cw * w * s, ch * s);
        if (c.st === 3) {
            g.globalAlpha = rackFade; g.strokeStyle = '#e0404a'; g.lineWidth = 3;
            g.beginPath(); g.moveTo(x + cw * 0.3, y + ch * 0.3); g.lineTo(x + cw * 0.7, y + ch * 0.7); g.moveTo(x + cw * 0.7, y + ch * 0.3); g.lineTo(x + cw * 0.3, y + ch * 0.7); g.stroke();
        } else if (c.st === 0) {
            if (c.shake > 0) { rr(g, x + 1, y + 1, cw - 2, ch - 2, 9); g.strokeStyle = '#e0404a'; g.lineWidth = 3; g.stroke(); }
            if (!api.touch && c.key < 10 && k >= 1) text(String((c.key + 1) % 10), x + 8, y + 12, 11, face === backFace ? '#cfc6e0' : '#8a8172', 'left', 700);
            if (kbd && i === focus && state === 'pick') { rr(g, x - 2, y - 2, cw + 4, ch + 4, 11); g.strokeStyle = '#ffd24a'; g.lineWidth = 3; g.stroke(); }
        }
        g.globalAlpha = 1;
    }
    function updateCards(dt) {
        var i, c, k = Math.min(1, dt * 12);
        for (i = 0; i < cards.length; i++) {
            c = cards[i];
            if (c.deal < 0.16) c.deal += dt;
            c.x += (c.hx - c.x) * k; c.y += (c.hy - c.y) * k;
            if (c.up && c.flip < 1) c.flip = Math.min(1, c.flip + dt / 0.18);
            if (c.shake > 0) c.shake -= dt;
            if (c.st === 1) { c.fly += dt / 0.22; if (c.fly >= 1) c.st = 2; }
        }
    }
    function mixRack() {                                   /* the cards left on the rack change places */
        var on = cards.filter(onRack), slots = on.map(function (c) { return c.slot; }), to = shuffled(slots), i;
        if (on.length > 1 && to.every(function (s, j) { return s === slots[j]; })) to.push(to.shift());
        for (i = 0; i < on.length; i++) { on[i].slot = to[i]; home(on[i]); }
        api.sfx('move');
    }

    /* keyboard: the arrows move a frame over the cards still on the rack, a number key picks its card at once */
    function firstCard() { for (var i = 0; i < cards.length; i++) if (cards[i].st === 0 && cards[i].slot === lowestSlot()) return i; return -1; }
    function lowestSlot() { var m = 99; for (var i = 0; i < cards.length; i++) if (cards[i].st === 0 && cards[i].slot < m) m = cards[i].slot; return m; }
    function cardInSlot(s) { for (var i = 0; i < cards.length; i++) if (cards[i].slot === s && cards[i].st === 0) return i; return -1; }
    function moveFocus(dx, dy) {
        kbd = true;
        if (focus < 0 || !cards[focus] || cards[focus].st !== 0) { focus = firstCard(); return; }
        var s = cards[focus].slot, col = s % cols, row = Math.floor(s / cols), tries = cols * rows, j;
        while (tries-- > 0) {
            col += dx; row += dy;
            if (col < 0) { col = cols - 1; row--; } else if (col >= cols) { col = 0; row++; }
            if (row < 0) row = rows - 1; else if (row >= rows) row = 0;
            j = cardInSlot(row * cols + col);
            if (j >= 0) { focus = j; api.sfx('move'); return; }
        }
    }
    function cardWithKey(n) { for (var i = 0; i < cards.length; i++) if (cards[i].key === n) return i; return -1; }
