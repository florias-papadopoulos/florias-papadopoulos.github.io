
    /* ---------- layout: the stage on top, under it the pet's corner (with the lives and the three slots) and the rack ---------- */
    var back = null, curt = null, front = null, crowd = null;   /* sheets drawn once per era and size */
    var feetY = 0, hudX = 0, hudW = 0, baseCol = '#5a5262';
    function fit(s) {
        W = Math.max(240, s.w); H = Math.max(200, s.h);
        dpr = Math.min(2, window.devicePixelRatio || 1);
        wide = W > H * 1.1 && (W >= 700 || H < 420);         /* a laptop, or any phone held sideways */
        /* a phone held sideways (wide and short): a lower stage, so two rows of cards still fit under it */
        stageH = Math.round(wide ? H * (H < 420 ? 0.34 : 0.46) : clamp(H * 0.34, 170, 340));
        valH = Math.round(stageH * 0.2); floorY = Math.round(stageH * 0.72); crowdH = Math.round(stageH * 0.16);
        pillar = Math.round(clamp(W * 0.02, 6, 22));
        feetY = floorY + stageH * 0.07;
        stageS = Math.min((feetY - valH * 0.85) / 96, W * 0.42 / 118);
        barY = stageH;
        var top = stageH + barH, room;
        /* the shell's corner pet sits at the bottom right on screens wider than a phone: the rack stays clear of it */
        var mascot = document.querySelector('.arcade .mascot'), corner = !!mascot && getComputedStyle(mascot).display !== 'none';
        if (wide) {
            Z.x = 0; Z.y = top; Z.w = Math.round(clamp(W * 0.27, 230, 380)); Z.h = H - top;
            R.x = Z.w; R.y = top + 12; R.w = W - Z.w - (corner ? 116 : 16); R.h = H - R.y - 12;
            room = Z.h - 132;
            petS = Math.min((Z.w - 36) / 118, room / 96);
            petX = Z.x + (Z.w - 118 * petS) / 2 - 4 * petS; petY = Z.y + 44 + (room - 96 * petS) / 2 + 6 * petS;
            hudX = Z.x + 18; hudW = Z.w - 36;
        } else {
            petS = Math.min((clamp(H * 0.22, 104, 190) - 8) / 96, W * 0.42 / 118);
            Z.x = 0; Z.y = top; Z.w = W; Z.h = Math.round(96 * petS + 8);
            R.x = 8; R.y = Z.y + Z.h + 4; R.w = W - 16; R.h = H - R.y - (corner ? 84 : 8);
            petX = 6 - 4 * petS; petY = Z.y + (Z.h - 96 * petS) / 2 + 6 * petS;
            hudX = Math.round(petX + 122 * petS + 10); hudW = W - 10 - hudX;
        }
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        cv.style.width = W + 'px'; cv.style.height = H + 'px';
        buildCrowd(); buildBack(shown); buildCurtain(era); buildFront(era);
        layoutCards(true);
        hint.style.top = Math.round(R.y + R.h / 2) + 'px'; hint.style.left = Math.round(R.x + R.w / 2) + 'px';
        hint.style.maxWidth = Math.round(R.w - 12) + 'px';
        draw();
    }

    /* a piece fitted into a box of w x h pixels around (x, y): the cards, and the big faint signs on the back wall */
    function drawPiece(c, p, x, y, w, h) {
        var b = p.box, pair = p.at === 'feet', bw = b[2] - b[0] + (pair ? 15 : 0), k = Math.min(w / bw, h / (b[3] - b[1]));
        c.save();
        c.translate(x, y); c.scale(k, k); c.translate(-(b[0] + b[2]) / 2 - (pair ? 7.5 : 0), -(b[1] + b[3]) / 2);
        c.lineJoin = 'round'; c.lineCap = 'round';
        p.draw(c, ERA[p.era]);
        if (pair) { c.translate(15, 0); p.draw(c, ERA[p.era]); }
        c.restore();
    }

    function buildBack(e) {                                /* the open stage under the era's lights */
        back = sheet(W, stageH, back);
        var c = back.g, i, n = wide ? 5 : 3, mid = (valH + floorY) / 2, size = (floorY - valH) * 0.8;
        c.fillStyle = mix('#17131f', e.light, 0.32); c.fillRect(0, 0, W, stageH);
        c.fillStyle = 'rgba(0,0,0,.1)';
        for (i = 0; i * 30 < W; i += 2) c.fillRect(i * 30, 0, 30, floorY);
        c.globalAlpha = 0.3;
        drawPiece(c, BYERA[e.id].extra, W * 0.17, mid, size, size);
        drawPiece(c, BYERA[e.id].head, W * 0.83, mid, size, size);
        c.globalAlpha = 1;
        for (i = 0; i < n; i++) {
            var x = W * (i + 0.5) / n, sp = W / n * 0.52, gr = c.createLinearGradient(0, 0, 0, floorY + 10);
            gr.addColorStop(0, alpha(e.light, 0.6)); gr.addColorStop(1, alpha(e.light, 0.05));
            c.fillStyle = gr;
            c.beginPath(); c.moveTo(x - 5, 0); c.lineTo(x + 5, 0); c.lineTo(x + sp, floorY + 10); c.lineTo(x - sp, floorY + 10); c.closePath(); c.fill();
        }
        c.fillStyle = mix('#4a3527', e.light, 0.3); c.fillRect(0, floorY, W, stageH - floorY);
        c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, floorY, W, 2);
        c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 1;
        c.beginPath();
        for (i = -4; i * 44 < W + 200; i++) { c.moveTo(i * 44, floorY); c.lineTo(W / 2 + (i * 44 - W / 2) * 1.35, stageH); }
        c.stroke();
        c.save();
        c.translate(W / 2, feetY); c.scale(1, 0.2);
        var sg = c.createRadialGradient(0, 0, 0, 0, 0, 80 * stageS);
        sg.addColorStop(0, 'rgba(255,255,255,.5)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = sg; c.beginPath(); c.arc(0, 0, 80 * stageS, 0, TAU); c.fill();
        c.restore();
    }

    function buildCurtain(e) {                             /* the closed curtain, in the light of the next era */
        var h = stageH, fw = clamp(W / 22, 16, 34), i;       /* down to the crowd: nothing of the stage shows when it is closed */
        curt = sheet(W, h, curt);
        var c = curt.g;
        baseCol = mix('#5a5262', e.c, L.wash);
        c.fillStyle = baseCol; c.fillRect(0, 0, W, h);
        for (i = 0; i * fw < W; i++) {
            c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(i * fw, 0, fw * 0.42, h);
            c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(i * fw + fw * 0.6, 0, fw * 0.22, h);
        }
        var gr = c.createRadialGradient(W / 2, h * 0.55, 0, W / 2, h * 0.55, Math.max(W * 0.5, h));
        gr.addColorStop(0, alpha(e.light, 0.42 * L.wash)); gr.addColorStop(1, alpha(e.light, 0));
        c.fillStyle = gr; c.fillRect(0, 0, W, h);
        c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(W / 2 - 1, 0, 2, h);
    }

    function buildFront(e) {                               /* everything that does not move: frame, sign, backstage */
        front = sheet(W, H, front);
        var c = front.g, i, n, w, x;
        /* the drape along the top and the frame */
        var dark = mix(baseCol, '#000000', 0.3), vy = valH * 0.66;
        c.fillStyle = dark; c.fillRect(0, 0, W, vy);
        n = Math.max(3, Math.round(W / (valH * 1.5))); w = W / n;
        for (i = 0; i < n; i++) {
            c.beginPath(); c.ellipse((i + 0.5) * w, vy - 1, w / 2, valH * 0.34, 0, 0, TAU / 2); c.closePath();
            c.fillStyle = dark; c.fill();
            c.beginPath(); c.ellipse((i + 0.5) * w, vy - 1, w / 2, valH * 0.34, 0, 0, TAU / 2);
            c.strokeStyle = '#d8b45a'; c.lineWidth = 2; c.stroke();
        }
        c.fillStyle = '#1e1a26'; c.fillRect(0, 0, pillar, stageH); c.fillRect(W - pillar, 0, pillar, stageH);
        c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(pillar - 2, 0, 2, stageH); c.fillRect(W - pillar, 0, 2, stageH);
        /* the sign: the next era, in its colour (in plain colours on Hard) */
        var size = Math.min(valH * 0.46, 30), max = W - 2 * pillar - 44, plate = L.colour ? e.c : '#f1ede4', ph = Math.round(valH * 0.76);
        c.font = '800 ' + size + 'px ' + FONT;
        w = c.measureText(e.name).width;
        if (w > max) { size = size * max / w; c.font = '800 ' + size + 'px ' + FONT; w = max; }
        w = Math.max(w + 32, ph * 2.6); x = (W - w) / 2;
        rr(c, x, Math.round(valH * 0.1), w, ph, 8);
        c.fillStyle = plate; c.fill();
        c.strokeStyle = !L.colour ? '#8a8172' : isLight(e.c) ? e.d : e.l; c.lineWidth = 2; c.stroke();
        c.fillStyle = isLight(plate) ? '#2b2118' : '#ffffff';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(e.name, W / 2, Math.round(valH * 0.1) + ph / 2 + 1);
        /* backstage: a dark room, a lit mirror behind the pet, a panel for the rack */
        c.fillStyle = '#2a2533'; c.fillRect(0, stageH, W, H - stageH);
        var mx = petX + 6 * petS, my = petY - 4 * petS, mw = 114 * petS, mh = 88 * petS;
        rr(c, mx - 4, my - 4, mw + 8, mh + 8, 10); c.fillStyle = '#6f5637'; c.fill();
        var mg = c.createLinearGradient(0, my, 0, my + mh);
        mg.addColorStop(0, '#e9edf3'); mg.addColorStop(1, '#c5cedb');
        rr(c, mx, my, mw, mh, 7); c.fillStyle = mg; c.fill();
        c.fillStyle = 'rgba(255,255,255,.5)';
        c.beginPath(); c.moveTo(mx + mw * 0.12, my + 4); c.lineTo(mx + mw * 0.3, my + 4); c.lineTo(mx + mw * 0.12, my + mh * 0.5); c.lineTo(mx + 4, my + mh * 0.5); c.lineTo(mx + 4, my + mh * 0.3); c.closePath(); c.fill();
        n = Math.max(4, Math.round(mw / 30));
        for (i = 0; i <= n; i++) { c.beginPath(); c.arc(mx + mw * i / n, my - 4, 3.2, 0, TAU); c.fillStyle = '#ffe9a8'; c.fill(); c.strokeStyle = '#6f5637'; c.lineWidth = 1; c.stroke(); }
        rr(c, mx + 4 * petS, petY + 85 * petS, mw - 8 * petS, Math.max(5, 6 * petS), 3); c.fillStyle = '#4a3f5c'; c.fill();
        rr(c, R.x - 4, R.y - 2, R.w + 8, R.h + 6, 10); c.fillStyle = '#342d40'; c.fill();
    }

    function buildCrowd() {                                /* two rows of heads in front of the stage */
        crowd = sheet(W, crowdH + 6, crowd);
        var c = crowd.g, seed = 7, row, x, r, y;
        function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
        for (row = 0; row < 2; row++) {
            c.fillStyle = row ? '#15121b' : '#2b2536';
            for (x = row ? -6 : 8; x < W + 20; x += crowdH * (0.62 + rand() * 0.2)) {
                r = crowdH * (0.2 + rand() * 0.06 + row * 0.04); y = crowdH * (row ? 0.52 : 0.26) + rand() * crowdH * 0.12;
                c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
                c.beginPath(); c.ellipse(x, y + r * 2.3, r * 1.9, r * 1.7, 0, 0, TAU); c.fill();
            }
        }
    }

    /* ---------- confetti and the words that pop up on the stage ---------- */
    var bits = [], words = [], i0;
    for (i0 = 0; i0 < 40; i0++) bits.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, col: '#fff', s: 4 });
    for (i0 = 0; i0 < 6; i0++) words.push({ on: false, s: '', x: 0, y: 0, t: 0, life: 1, col: '#fff', size: 16 });
    function confetti(e) {
        if (api.reducedMotion) return;
        var cols = [e.light, e.l, '#ffffff', isLight(e.c) ? e.d : e.c];
        for (var i = 0; i < bits.length; i++) {
            var b = bits[i];
            b.on = true; b.x = pillar + Math.random() * (W - 2 * pillar); b.y = valH * 0.6 - Math.random() * 30;
            b.vx = (Math.random() - 0.5) * 70; b.vy = (0.45 + Math.random() * 0.6) * stageH; b.a = Math.random() * TAU; b.va = (Math.random() - 0.5) * 12;
            b.col = cols[i % 4]; b.s = 3 + Math.random() * 3 * (wide ? 1.4 : 1);
        }
    }
    function word(s, x, y, col, size, life) {
        for (var i = 0; i < words.length; i++) if (!words[i].on) {
            var w = words[i];
            w.on = true; w.s = s; w.x = x; w.y = y; w.t = 0; w.life = life || 1.1; w.col = col; w.size = size;
            return;
        }
    }
    function drawBits(dt) {
        var i, b, w;
        for (i = 0; i < bits.length; i++) {
            b = bits[i];
            if (!b.on) continue;
            b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
            if (b.y > stageH - crowdH * 0.5) { b.on = false; continue; }
            g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.col; g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); g.restore();
        }
        g.textAlign = 'center'; g.textBaseline = 'middle';
        for (i = 0; i < words.length; i++) {
            w = words[i];
            if (!w.on) continue;
            w.t += dt;
            if (w.t > w.life) { w.on = false; continue; }
            g.globalAlpha = clamp((w.life - w.t) * 4, 0, 1) * clamp(w.t * 10, 0, 1);
            g.font = '800 ' + w.size + 'px ' + FONT;
            g.lineWidth = Math.max(3, w.size * 0.22); g.strokeStyle = 'rgba(20,16,28,.85)';
            var y = w.y - (api.reducedMotion ? 0 : w.t * 14);
            g.strokeText(w.s, w.x, y); g.fillStyle = w.col; g.fillText(w.s, w.x, y);
        }
        g.globalAlpha = 1;
    }

    /* ---------- the stage: back wall, the pet on it, curtain, frame, crowd ---------- */
    var WALK0 = 0.45, WALK1 = 1.5, POSE1 = 2.4, CLOSE1 = 2.85;   /* seconds into the show: walk in, pose, curtain down */
    var stagePet = { phase: null, hop: 0, t: 0, face: 'open', fit: worn, pop: null, bad: false, wave: 0 };
    function drawStage(now) {
        var t = now / 1000, i;
        if (open > 0.002) {
            g.drawImage(back.cv, 0, 0, W, stageH);
            if (state === 'show' || state === 'over') {
                var p = clamp((showT - WALK0) / (WALK1 - WALK0), 0, 1), q = 1 - (1 - p) * (1 - p);
                var x0 = -124 * stageS, x1 = W / 2 - 58 * stageS, posing = showT > WALK1;
                stagePet.phase = p < 1 ? showT * 13 : null;
                stagePet.t = t;
                stagePet.bad = wornBad;
                stagePet.face = showOk ? (posing ? 'happy' : 'open') : 'oops';
                stagePet.hop = showOk && posing && !api.reducedMotion ? Math.abs(Math.sin((showT - WALK1) * 9)) * 4 * clamp(1.6 - (showT - WALK1) * 2, 0, 1) : 0;
                stagePet.wave = posing && showOk ? Math.sin((showT - WALK1) * 10) * 0.12 : 0;
                drawPet(g, x0 + (x1 - x0) * q, feetY - 87.5 * stageS, stageS, stagePet);
            }
        }
        if (open < 0.998) {
            var h = stageH, half = W / 2, w = half * (1 - open * 0.93);
            g.drawImage(curt.cv, 0, 0, curt.cv.width / 2, curt.cv.height, 0, 0, w, h);
            g.drawImage(curt.cv, curt.cv.width / 2, 0, curt.cv.width / 2, curt.cv.height, W - w, 0, w, h);
        }
        g.drawImage(front.cv, 0, 0, W, H);
        /* the crowd bobs and holds up lights when a change was made in time */
        var cheer = state === 'show' && showOk ? clamp((showT - WALK1 + 0.3) * 3, 0, 1) * clamp((POSE1 + 0.2 - showT) * 3, 0, 1) : 0;
        var bob = api.reducedMotion ? 0 : cheer * Math.abs(Math.sin(t * 8)) * 3;
        g.drawImage(crowd.cv, 0, stageH - crowdH - bob, W, crowdH + 6);
        if (cheer > 0.02) {
            var n = Math.max(6, Math.round(W / 34));
            g.globalAlpha = cheer;
            for (i = 0; i < n; i++) {
                var lx = (i + 0.5) * W / n + Math.sin(i * 12.9) * 6, ly = stageH - crowdH - 5 - (api.reducedMotion ? 3 : Math.abs(Math.sin(t * 6 + i * 1.7)) * 7);
                g.beginPath(); g.arc(lx, ly, 2.8, 0, TAU); g.fillStyle = i % 3 ? shown.light : '#ffffff'; g.fill();
            }
            g.globalAlpha = 1;
        }
    }

    /* ---------- the bar, the pet backstage, lives, streak and the three slots ---------- */
    var backPet = { phase: null, hop: 0, t: 0, face: 'open', fit: outfit, pop: pop, bad: false, wave: 0 };
    var petShift = 0;                                      /* the pet walks off to the stage and comes back */
    function text(s, x, y, size, col, align, weight) {
        g.font = (weight || 700) + ' ' + size + 'px ' + FONT;
        g.textAlign = align || 'left'; g.textBaseline = 'middle';
        g.fillStyle = col; g.fillText(s, x, y);
    }
    function drawBackstage(now) {
        var t = now / 1000, i, x, y, w;
        /* the bar */
        var f = state === 'pick' || state === 'deal' ? clamp(left / total, 0, 1) : state === 'ready' ? 1 : 0;
        g.fillStyle = '#17131f'; g.fillRect(0, barY, W, barH);
        g.fillStyle = missT > 0 || f < 0.25 ? '#ff5c5c' : L.colour ? (isLight(era.light) ? era.light : mix(era.light, '#ffffff', 0.35)) : '#e6e0ee';
        if (f > 0) g.fillRect(0, barY + 2, Math.round(W * f), barH - 4);
        /* the pet at its mirror */
        if (Math.abs(petShift) < 126 * petS) {
            backPet.t = t;
            backPet.phase = petShift !== 0 ? t * 13 : null;
            backPet.bad = wornBad && state === 'show' && !prepared;
            backPet.face = backPet.bad ? 'oops' : pop.head + pop.body + pop.extra > 0.2 ? 'happy' : 'open';
            if (petShift !== 0) { g.save(); g.beginPath(); g.rect(petX + 6 * petS - 4, Z.y, 114 * petS + 8, Z.h); g.clip(); }
            drawPet(g, petX + petShift, petY, petS, backPet);
            if (petShift !== 0) g.restore();
        }
        /* lives, streak, change number */
        var top = wide ? Z.y + 22 : Z.y + Math.max(15, Z.h * 0.15), hs = wide ? 9 : 7.5;
        for (i = 0; i < L.lives; i++) {
            var gone = i >= lives, blink = gone && i === lives && lifeT > 0 && Math.floor(lifeT * 8) % 2 === 0;
            heart(g, hudX + hs + i * hs * 2.7, top, hs, gone && !blink ? null : '#ff5c7a', gone && !blink ? 1.5 : 0, '#6b6478');
        }
        var mult = clean ? Math.min(MAXMULT, streak + 1) : 1;
        if (mult > 1) text('x' + mult, hudX + hs * 2.7 * L.lives + 6, top + 1, wide ? 17 : 15, '#ffd24a', 'left', 800);
        text(round ? 'Change ' + round : '', hudX + hudW, top + 1, wide ? 14 : 12, '#b9b1c8', 'right', 600);
        /* the three slots */
        var ch2 = wide ? 30 : 26, gp = wide ? 8 : 5;
        y = wide ? Z.y + Z.h - 84 : top + Math.max(14, Z.h * 0.14);
        w = (hudW - 2 * gp) / 3;
        for (i = 0; i < 3; i++) {
            var done = !!outfit[SLOTS[i]] && outfit[SLOTS[i]].era === era.id;
            x = hudX + i * (w + gp);
            rr(g, x, y, w, ch2, 7);
            g.fillStyle = done ? '#3f8a52' : '#3d3549'; g.fill();
            g.strokeStyle = done ? '#7fd69a' : '#5d536c'; g.lineWidth = 1.5; g.stroke();
            text(SLOTNAME[SLOTS[i]], x + w / 2 + (done ? 6 : 0), y + ch2 / 2 + 1, w < 60 ? 11 : 13, done ? '#ffffff' : '#d9d3e6', 'center', 700);
            if (done) {
                var tx = x + w / 2 - g.measureText(SLOTNAME[SLOTS[i]]).width / 2 - 6, ty = y + ch2 / 2;
                g.beginPath(); g.moveTo(tx - 4, ty); g.lineTo(tx - 1, ty + 3.5); g.lineTo(tx + 4.5, ty - 4);
                g.strokeStyle = '#ffffff'; g.lineWidth = 2.2; g.stroke();
            }
        }
        /* a line about a new twist or the last change */
        if (noteT > 0 && note) {
            var ny = y + ch2 + (wide ? 22 : 14), size = wide ? 14 : 12, lines = wrapText(note, hudW, size);
            g.globalAlpha = clamp(noteT * 3, 0, 1);
            for (i = 0; i < lines.length && i < 3; i++) text(lines[i], wide ? hudX + hudW / 2 : hudX, ny + i * (size + 3), size, '#ffe9a8', wide ? 'center' : 'left', 600);
            g.globalAlpha = 1;
        }
    }
    var wrapKey = '', wrapOut = [];
    function wrapText(s, w, size) {                        /* split into lines of at most w pixels (kept until the text changes) */
        var key = s + '|' + Math.round(w) + '|' + size;
        if (key === wrapKey) return wrapOut;
        var parts = s.split(' '), cur = '', out = [];
        g.font = '600 ' + size + 'px ' + FONT;
        for (var i = 0; i < parts.length; i++) {
            var next = cur ? cur + ' ' + parts[i] : parts[i];
            if (cur && g.measureText(next).width > w) { out.push(cur); cur = parts[i]; } else cur = next;
        }
        if (cur) out.push(cur);
        wrapKey = key; wrapOut = out;
        return out;
    }
    function say(s, secs) { note = s; noteT = secs || 3; }
