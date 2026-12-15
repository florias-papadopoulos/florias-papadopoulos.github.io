
    /* ---------- drawing what moves: things, tyre marks, vehicles, the pet at the wheel, effects ---------- */
    function seen(x, y, m) { return y > vb - m && y < vt + m && x > vl - m && x < vr + m; }
    function drawMarks() {
        var n = Math.min(markN, MARKS), j, i, k, a;
        if (!n) return;
        g.strokeStyle = 'rgba(6,7,12,.5)'; g.lineWidth = 4.5; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath();
        for (k = 0; k < 2; k++) {
            a = k ? markR : markL;
            for (j = markN - n; j < markN; j++) {
                i = j % MARKS;
                if (markOn[i] && j > markN - n) g.lineTo(a[i * 2], -a[i * 2 + 1]); else g.moveTo(a[i * 2], -a[i * 2 + 1]);
            }
        }
        g.stroke(); g.lineCap = 'butt';
    }
    function drawThings() {
        var i, o, s;
        for (i = oLo; i < objs.length && (o = objs[i]).y < vt + 60; i++) {
            if (!o.on || o.x < vl - 40 || o.x > vr + 40) continue;
            if (!SOLID[o.k]) imgK(o.k === 'star' ? sprStar : o.k === 'shades' ? sprShades : sprBolt, o.x, o.y, CALM ? 1 : 1 + 0.1 * Math.sin(clock * 5 + o.y * 0.05));
            else if (o.k === 'rock') img(sprRocks[o.spr], o.x, o.y);
            else {
                s = o.k === 'pcar' ? sprCars[o.spr] : o.k === 'cone' ? sprCone : sprBoard;
                road(o.y); at(o.x, o.y, (o.k === 'cone' ? 0 : Math.atan(RSL)) + o.rot);
                if (o.fly > 0) g.globalAlpha = Math.min(1, o.fly * 3);
                g.drawImage(s, -s.uw / 2, -s.uh / 2, s.uw, s.uh);
                g.globalAlpha = 1; world();
            }
        }
    }
    /* headlights and tail lights, added on top of the road before the vehicles themselves */
    function beam(s, front) { g.drawImage(s, -s.uw / 2, -front - s.uh, s.uw, s.uh); }
    function drawLights() {
        var i, t, q, night = 1 - dawn * 0.75;
        glowOn();
        for (i = 0; i < traffic.length; i++) {
            t = traffic[i];
            if (!t.on || !seen(t.x, t.y, 140)) continue;
            at(t.x, t.y, t.rot); g.globalAlpha = night; beam(sprBeamS, 24);
            g.drawImage(sprTail, -19, 14, 20, 20); g.drawImage(sprTail, -1, 14, 20, 20);
        }
        for (i = 0; i < crew.length; i++) {
            q = crew[i];
            if (!q.on || !seen(q.x, q.y, 240)) continue;
            at(q.x, q.y, q.rot); g.globalAlpha = night; beam(q.van ? sprBeam : sprBeamS, q.van ? 34 : 16);
        }
        at(car.x, car.y, car.h + car.vis); g.globalAlpha = night; beam(sprBeam, 26);
        g.globalAlpha = car.brake ? 1 : 0.45;
        g.drawImage(sprTail, -24, 14, car.brake ? 30 : 22, car.brake ? 30 : 22); g.drawImage(sprTail, car.brake ? -6 : 2, 14, car.brake ? 30 : 22, car.brake ? 30 : 22);
        glowOff(); world();
    }
    /* the pet in the driver's seat, from above: head, ears, paws on the wheel, the tail over the boot.
       Drawn in the car's own frame (forward is up), fur from the visitor's look. */
    function drawPet() {
        var lean = car.steer * 2, hx = lean, hy = 4, wag = CALM ? 0 : Math.sin(clock * 8), fl, flap, sd;
        g.lineJoin = 'round'; g.lineCap = 'round';
        g.strokeStyle = C.tail; g.lineWidth = DOG ? 4 : 4.6; g.beginPath();
        if (DOG) { g.moveTo(0, 15); g.lineTo(wag * 6, 24); }
        else { g.moveTo(6, 14); g.quadraticCurveTo(16 + wag * 2, 19, 12 + wag * 4, 30); }
        g.stroke();
        g.fillStyle = C.fur; oval(g, lean * 0.4, 11, 9.5, 6); g.fill();                       /* shoulders */
        g.fillStyle = C.cream; disc(g, -4.6 + car.steer * 1.6, -2.2, 2.7); g.fill(); disc(g, 4.6 + car.steer * 1.6, -2.2, 2.7); g.fill();   /* paws */
        g.strokeStyle = C.line; g.lineWidth = 1;
        if (DOG) {
            fl = clamp(car.v / L.top, 0, 1.3); flap = CALM ? 0 : Math.sin(clock * 15) * 0.14 * fl;   /* the ears fly in the wind */
            g.fillStyle = C.ear;
            oval(g, hx - 10.5, hy + 1 + fl * 3.5, 4.8, 9, 0.3 + fl * 0.3 + flap); g.fill(); g.stroke();
            oval(g, hx + 10.5, hy + 1 + fl * 3.5, 4.8, 9, -0.3 - fl * 0.3 - flap); g.fill(); g.stroke();
            g.fillStyle = C.head; disc(g, hx, hy, 9.6); g.fill(); g.stroke();
            g.fillStyle = C.cream; oval(g, hx, hy - 9, 5, 6.2); g.fill(); g.stroke();          /* the snout */
            g.fillStyle = C.nose; oval(g, hx, hy - 13.8, 2.8, 2); g.fill();
            if (car.boost > 0) { g.fillStyle = '#ff7f9a'; oval(g, hx + 5.5, hy - 8, 1.9, 3.6, 0.7); g.fill(); }   /* tongue out */
        } else {
            g.fillStyle = C.head; oval(g, hx, hy, 10.8, 9.6); g.fill(); g.stroke();
            for (sd = -1; sd <= 1; sd += 2) {                                                 /* pointed ears */
                g.fillStyle = C.fur; g.beginPath(); g.moveTo(hx + sd * 10.4, hy - 0.5); g.lineTo(hx + sd * 12, hy - 13.5); g.lineTo(hx + sd * 2.6, hy - 8.4); g.closePath(); g.fill(); g.stroke();
                g.fillStyle = '#f4b3bf'; g.beginPath(); g.moveTo(hx + sd * 9, hy - 3.5); g.lineTo(hx + sd * 10.6, hy - 10.6); g.lineTo(hx + sd * 5.2, hy - 7.6); g.closePath(); g.fill();
            }
            g.strokeStyle = C.stripe; g.lineWidth = 1.7; g.beginPath();                        /* stripes on the head */
            g.moveTo(hx, hy - 3); g.lineTo(hx, hy + 4); g.moveTo(hx - 4, hy - 1.5); g.lineTo(hx - 3.4, hy + 4); g.moveTo(hx + 4, hy - 1.5); g.lineTo(hx + 3.4, hy + 4);
            g.stroke();
            g.fillStyle = C.cream; oval(g, hx, hy - 8.2, 4.4, 2.8); g.fill();                  /* muzzle, nose, whiskers */
            g.fillStyle = C.nose; disc(g, hx, hy - 10.3, 1.3); g.fill();
            g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.8; g.beginPath();
            for (sd = -1; sd <= 1; sd += 2) { g.moveTo(hx + sd * 4, hy - 8.4); g.lineTo(hx + sd * 12.5, hy - 11); g.moveTo(hx + sd * 4, hy - 7.6); g.lineTo(hx + sd * 12.5, hy - 6.6); }
            g.stroke();
        }
        if (car.hidden > 0) {                                                                 /* the sunglasses */
            g.fillStyle = '#17131c'; rr(g, hx - 8.6, hy - 7.2, 7.4, 4.6, 2); g.fill(); rr(g, hx + 1.2, hy - 7.2, 7.4, 4.6, 2); g.fill();
            g.strokeStyle = '#ff9ad6'; g.lineWidth = 1; g.beginPath(); g.moveTo(hx - 8.6, hy - 6); g.lineTo(hx + 8.6, hy - 6); g.stroke();
        }
    }
    function drawVehicles() {
        var i, t, q, s, k, cx, cy;
        for (i = 0; i < traffic.length; i++) {
            t = traffic[i];
            if (!t.on || !seen(t.x, t.y, 50)) continue;
            at(t.x, t.y, t.rot); s = sprCars[t.spr]; g.drawImage(s, -s.uw / 2, -s.uh / 2, s.uw, s.uh);
        }
        for (i = 0; i < crew.length; i++) {
            q = crew[i];
            if (!q.on || !seen(q.x, q.y, 70)) continue;
            at(q.x, q.y, q.rot); s = q.van ? sprVan : sprScoot[q.spr]; g.drawImage(s, -s.uw / 2, -s.uh / 2, s.uw, s.uh);
            if (q.glow > 0.02) {                           /* the camera: a flash (a soft steady glow with reduced motion) */
                cx = q.van ? 0 : 10; cy = q.van ? -19 : -16; k = CALM ? 0.5 : 0.45 + 0.65 * q.glow;
                glowOn(); g.globalAlpha = Math.min(1, q.glow * (CALM ? 1 : 1.3));
                s = CALM ? sprGlowW : sprFlash; g.drawImage(s, cx - s.uw * k / 2, cy - s.uh * k / 2, s.uw * k, s.uh * k);
                glowOff();
            }
            if (car.hidden > 0 || q.slip > 0) {            /* lost the car, or slipping */
                world(); g.fillStyle = '#ffe45c'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
                g.fillText(q.slip > 0 ? '!' : '?', q.x, -q.y - (q.van ? 52 : 34));
            }
        }
        world();
        if (car.slide || car.boost > 0) {                  /* the ring around the car: slide charge, then the boost running out */
            k = car.slide ? car.charge / CHARGE_MAX : Math.min(1, car.boost / 1.55);
            g.lineWidth = 4; g.lineCap = 'round';
            g.strokeStyle = car.slide ? (car.lvl >= 3 ? '#ff8fd0' : car.lvl === 2 ? '#ffd84a' : car.lvl === 1 ? '#eaf6ff' : 'rgba(234,246,255,.4)') : '#6fe1ff';
            g.beginPath(); g.arc(car.x, -car.y, 42, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); g.lineCap = 'butt';
        }
        if (car.hidden > 0) {
            g.strokeStyle = 'rgba(255,154,214,.7)'; g.lineWidth = 2.5; g.setLineDash([7, 7]); g.lineDashOffset = CALM ? 0 : -clock * 30;
            g.beginPath(); g.arc(car.x, -car.y, 48, 0, TAU); g.stroke(); g.setLineDash([]);
        }
        at(car.x, car.y, car.h + car.vis);
        g.drawImage(sprCar, -23, -36, 46, 72);
        drawPet();
        world();
    }
    function drawParts() {
        var i, p, k, add = false;
        for (i = 0; i < parts.length; i++) {
            p = parts[i];
            if (p.t <= 0) continue;
            if (p.add !== add) { add = p.add; g.globalCompositeOperation = add ? 'lighter' : 'source-over'; }
            k = p.t / p.life; g.globalAlpha = k; imgK(p.s, p.x, p.y, p.k * (p.add ? 0.5 + k * 0.5 : 1.6 - k * 0.6));
        }
        glowOff();
    }

    /* ---------- the display: the way to the border, the film strip (exposure), the clock, floating words ---------- */
    var bannerT = 0, bannerText = '', dawnGrad = null;
    function banner(t) { bannerText = t; bannerT = 2.8; }
    function clockText(t) { var m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }
    function outlined(text, x, y, col) { g.lineWidth = 4; g.strokeStyle = 'rgba(8,10,20,.85)'; g.lineJoin = 'round'; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); }
    function drawHud() {
        var bw = Math.min(W - 24, 420), bx = Math.round((W - bw) / 2), by = 12, tot = GATE - START, p = progress(car.y),
            cuts = [0, (S1 - START) / tot, (S2 - START) / tot, 1], cols = ['#b07cff', '#5aa7e8', '#f0a35c'],
            sx = bx + 24, sy = by + 17, e = expo * 8, z = zoom * zf, i, q, x, f, t, sd;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (dawn > 0.01 && dawnGrad) { g.globalAlpha = dawn; g.fillStyle = dawnGrad; g.fillRect(0, 0, W, H * 0.7); g.globalAlpha = 1; }   /* the sun comes up ahead */
        if (whiteT > 0) { g.fillStyle = 'rgba(255,255,255,' + (whiteT * 0.75).toFixed(2) + ')'; g.fillRect(0, 0, W, H); }             /* the photo that got you */
        /* floating words, above the place they belong to */
        g.font = '800 15px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (i = 0; i < toasts.length; i++) {
            t = toasts[i];
            if (t.t <= 0) continue;
            g.globalAlpha = Math.min(1, t.t * 3);
            outlined(t.text, clamp((t.x - camX) * z + W / 2, 70, W - 70), H * CARY - (t.y - camY) * z - (1.2 - t.t) * 24, t.col);
        }
        if (bannerT > 0) {
            g.globalAlpha = Math.min(1, bannerT * 2, (2.8 - bannerT) * 4); g.font = '800 22px system-ui, sans-serif';
            outlined(bannerText, W / 2, Math.max(96, H * 0.2), '#fff');
        }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(10,12,22,.66)'; rr(g, bx - 6, by - 7, bw + 12, 53, 8); g.fill();
        /* the way: three sectors, the part driven in full colour, pursuers as red dots, the car, the gate */
        g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(bx, by, bw, 8);
        for (i = 0; i < 3; i++) {
            g.fillStyle = cols[i]; x = bx + bw * cuts[i] + (i ? 1 : 0);
            g.globalAlpha = 0.3; g.fillRect(x, by, bx + bw * cuts[i + 1] - x, 8);
            g.globalAlpha = 1; if (p > cuts[i]) g.fillRect(x, by, bx + bw * Math.min(p, cuts[i + 1]) - x, 8);
        }
        g.fillStyle = '#fff'; g.fillRect(bx + bw - 2, by - 3, 3, 14); g.fillStyle = '#e0453f'; g.fillRect(bx + bw - 2, by - 3, 3, 4); g.fillRect(bx + bw - 2, by + 5, 3, 4);
        g.fillStyle = '#ff5a4a';
        for (i = 0; i < crew.length; i++) { q = crew[i]; if (q.on && q.y > START) { disc(g, bx + bw * progress(q.y), by + 4, 3.2); g.fill(); } }
        x = bx + bw * p; g.fillStyle = '#fff'; disc(g, x, by + 4, 6); g.fill(); g.fillStyle = C.fur; disc(g, x, by + 4, 3.8); g.fill();
        /* a camera, then the film: eight frames, each one used up shows the pet */
        g.fillStyle = '#e9e9ee'; rr(g, bx, sy + 6, 18, 12, 2.5); g.fill(); g.fillRect(bx + 3, sy + 3, 6, 4);
        g.fillStyle = '#20222c'; disc(g, bx + 9, sy + 12, 4); g.fill(); g.fillStyle = '#7fd4ff'; disc(g, bx + 9, sy + 12, 1.9); g.fill();
        g.fillStyle = '#0d0d11'; rr(g, sx, sy, 157, 22, 3); g.fill();
        g.fillStyle = 'rgba(255,255,255,.42)';
        for (i = 0; i < 24; i++) { g.fillRect(sx + 5 + i * 6.3, sy + 2, 3, 2); g.fillRect(sx + 5 + i * 6.3, sy + 18, 3, 2); }
        for (i = 0; i < 8; i++) {
            x = sx + 4 + i * 19; f = clamp(e - i, 0, 1);
            g.fillStyle = '#34353f'; g.fillRect(x, sy + 5.5, 16, 11);
            if (f <= 0) continue;
            g.fillStyle = '#fff3c4'; g.fillRect(x, sy + 5.5, 16 * f, 11);
            if (f < 1) continue;
            g.fillStyle = '#2a1d16'; disc(g, x + 8, sy + 12, 3.3); g.fill();
            for (sd = -1; sd <= 1; sd += 2) {
                if (DOG) { oval(g, x + 8 + sd * 3.6, sy + 12.6, 1.5, 2.9, sd * -0.3); g.fill(); }
                else { g.beginPath(); g.moveTo(x + 8 + sd * 3.4, sy + 11.5); g.lineTo(x + 8 + sd * 3.4, sy + 6.8); g.lineTo(x + 8 + sd * 0.6, sy + 9.4); g.closePath(); g.fill(); }
            }
        }
        if (expo > 0.7) {                                  /* nearly caught: a red frame (it breathes, it does not blink) */
            g.strokeStyle = '#ff5a4a'; g.lineWidth = 2; g.globalAlpha = CALM ? 1 : 0.65 + 0.35 * Math.sin(clock * 5);
            rr(g, sx - 1.5, sy - 1.5, 160, 25, 4); g.stroke(); g.globalAlpha = 1;
        }
        if (car.hidden > 0) {                              /* hidden: the sunglasses and the time left */
            g.drawImage(sprShades, sx + 160, sy - 3, 34, 28);
            g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(sx + 196, sy + 9, 40, 5);
            g.fillStyle = '#ff9ad6'; g.fillRect(sx + 196, sy + 9, 40 * car.hidden / HIDE, 5);
        }
        g.font = '700 14px system-ui, sans-serif'; g.textAlign = 'right'; g.fillStyle = '#fff';
        g.fillText(clockText(time), bx + bw, sy + 12);
    }
    function draw() {
        if (!W) return;
        setView();
        drawGround(); drawPools(); drawMarks(); drawDeco(); drawThings(); drawLights(); drawVehicles(); drawOver(); drawParts();
        drawHud();
    }
