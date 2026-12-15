
    /* ---------- drawing helpers (units: the pet's own 110 x 90 drawing box) ---------- */
    var OL = '#3b2a1e';                                    /* the outline colour of the pet */
    var paths = {};
    function pth(d) { return paths[d] || (paths[d] = new Path2D(d)); }
    function paint(c, fill, lw, stroke) {                  /* fill and outline the current path (lw 0: no outline) */
        if (fill) { c.fillStyle = fill; c.fill(); }
        if (lw !== 0) { c.strokeStyle = stroke || OL; c.lineWidth = lw || 1.3; c.stroke(); }
    }
    function P(c, d, fill, lw, stroke) {                   /* the same for an SVG path string */
        var p = pth(d);
        if (fill) { c.fillStyle = fill; c.fill(p); }
        if (lw !== 0) { c.strokeStyle = stroke || OL; c.lineWidth = lw || 1.3; c.stroke(p); }
    }
    function line(c, d, col, lw) { P(c, d, null, lw, col); }
    function dot(c, x, y, r, fill, lw, stroke) { c.beginPath(); c.arc(x, y, r, 0, TAU); paint(c, fill, lw || 0, stroke); }
    function oval(c, x, y, rx, ry, rot, fill, lw, stroke) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); paint(c, fill, lw || 0, stroke); }
    function star(c, x, y, r, fill, lw) {
        c.beginPath();
        for (var i = 0; i < 10; i++) {
            var a = -TAU / 4 + i * TAU / 10, q = i % 2 ? r * 0.45 : r;
            if (i) c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
        }
        c.closePath();
        paint(c, fill, lw || 0);
    }
    function spark(c, x, y, r, fill) {                     /* a four pointed glint */
        c.beginPath();
        c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
        c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r);
        paint(c, fill, 0);
    }
    function heart(c, x, y, s, fill, lw, stroke) {
        c.beginPath();
        c.moveTo(x, y + s);
        c.bezierCurveTo(x - s * 1.7, y - s * 0.3, x - s * 0.6, y - s * 1.3, x, y - s * 0.45);
        c.bezierCurveTo(x + s * 0.6, y - s * 1.3, x + s * 1.7, y - s * 0.3, x, y + s);
        paint(c, fill, lw || 0, stroke);
    }
    function butterfly(c, x, y, s, fill) {
        oval(c, x - s * 0.85, y - s * 0.45, s * 0.85, s * 0.62, 0.5, fill, 0.7); oval(c, x + s * 0.85, y - s * 0.45, s * 0.85, s * 0.62, -0.5, fill, 0.7);
        oval(c, x - s * 0.6, y + s * 0.5, s * 0.58, s * 0.46, -0.5, fill, 0.7); oval(c, x + s * 0.6, y + s * 0.5, s * 0.58, s * 0.46, 0.5, fill, 0.7);
        c.beginPath(); c.moveTo(x, y - s * 0.9); c.lineTo(x, y + s * 0.9); paint(c, null, 1);
    }
    function flower(c, x, y, r, fill, mid) {
        for (var i = 0; i < 5; i++) dot(c, x + Math.cos(i * TAU / 5 - 1.57) * r * 0.62, y + Math.sin(i * TAU / 5 - 1.57) * r * 0.62, r * 0.5, fill, 0.6);
        dot(c, x, y, r * 0.38, mid, 0.5);
    }
    function feather(c, x, y, len, ang, fill, tip) {       /* from its root (x, y), pointing up when ang is 0 */
        c.save();
        c.translate(x, y); c.rotate(ang);
        oval(c, 0, -len * 0.55, len * 0.19, len * 0.45, 0, fill, 1);
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len * 0.92); paint(c, null, 0.6);
        dot(c, 0, -len * 0.86, len * 0.085, tip, 0.5);
        c.restore();
    }
    function rr(c, x, y, w, h, r) {                        /* a rounded box as the current path */
        c.beginPath();
        c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
        c.closePath();
    }
    function scallops(c, x0, x1, y, r, fill) {             /* a ruffle: half circles hanging under a hem */
        for (var x = x0 + r; x <= x1 - r + 0.1; x += r * 2) { c.beginPath(); c.arc(x, y, r, 0, TAU / 2); c.closePath(); paint(c, fill, 1); }
    }

    /* ---------- the pet: the corner pet's standing pose, redrawn in the canvas with the look's colours ---------- */
    var look = {}, furG = null, legG = null, headG = null, earG = null;
    var BODY = 'M24 49c0-10 9-15 26-14h18c13 0 19 7 17 17-2 10-10 12-20 12H40c-12 0-17-6-16-15z';
    var CATHEAD = 'M0-15.5C11-15.5 18.5-9 18.5 0c0 4-1.5 7-3 9l3 2-5 1 1.5 2.5H9C6 15.8 3 16.2 0 16.2s-6-.4-9-1.7h-6l1.5-2.5-5-1 3-2c-1.5-2-3-5-3-9 0-9 7.5-15.5 18.5-15.5z';
    var DOGHEAD = 'M0-15.5C11-15.5 17.5-9 17.5 0c0 9-7.5 16.2-17.5 16.2S-17.5 9-17.5 0c0-9 6.5-15.5 17.5-15.5z';
    var HEADX = 82, HEADY = 36;                            /* where the head sits on the standing body */
    function readLook() {
        var cs = getComputedStyle(document.documentElement);
        function v(n, d) { var s = cs.getPropertyValue(n).trim(); return s || d; }
        look.top = v('--fur-top', '#ffc06e'); look.bot = v('--fur-bot', '#f0932c'); look.head = v('--head-top', '#ffc479');
        look.dark = v('--fur-dark', '#de8a2c'); look.stripe = v('--stripe', '#cf7419'); look.tail = v('--tail', '#f5a03c');
        look.cream = v('--cream', '#ffe9c9'); look.iris = v('--iris', '#8ed383'); look.tuft = v('--tuft', '#fff4e2');
        look.whisker = v('--whisker', '#9a7a60'); look.ear = v('--ear', look.dark); look.nose = v('--nose', '#2b2220');
        look.calico = document.documentElement.dataset.cat === 'calico';
        furG = g.createLinearGradient(0, 35, 0, 64); furG.addColorStop(0, look.top); furG.addColorStop(1, look.bot);
        legG = g.createLinearGradient(0, 54, 0, 87); legG.addColorStop(0, look.top); legG.addColorStop(1, look.bot);
        earG = g.createLinearGradient(0, -27, 0, -5); earG.addColorStop(0, look.top); earG.addColorStop(1, look.bot);
        headG = g.createRadialGradient(-3, -6, 0, -3, -6, 29); headG.addColorStop(0, look.head); headG.addColorStop(1, look.bot);
    }
    readLook();

    /* one leg: x of its left edge, x of its paw, its pivot, its swing in radians; boots go on with the leg */
    function leg(c, x, foot, pivot, ang, fill, near, boots) {
        c.save();
        c.translate(pivot, 56); c.rotate(ang); c.translate(-pivot, -56);
        rr(c, x, 54, 9, 28, 4.5); paint(c, fill, 2);
        oval(c, foot, 84, 6.2, 3.5, 0, fill, 2);
        if (near) line(c, 'M' + (foot - 1.5) + ' 82.6v2.2M' + (foot + 1.5) + ' 82.6v2.2', OL, 1);
        if (boots) { c.translate(foot, 84); boots.draw(c, ERA[boots.era]); }
        c.restore();
    }
    /* o: phase (walk cycle in radians, or null when standing), hop (pixels up, in units), t (seconds, for the tail
       and the blink), face ('open', 'happy' or 'oops'), fit ({head, body, extra} pieces), pop ({head, body, extra}
       0 to 1: a piece just put on swells for a moment), bad (true: thrown on in a hurry, the hat askew, the coat
       back to front, boots on two legs only), wave (the raised paw's swing) */
    function drawPet(c, x, y, s, o) {
        var walking = o.phase !== null && o.phase !== undefined;
        var sw = walking ? Math.sin(o.phase) * 0.42 : 0;
        var bob = (walking ? -1.6 * Math.abs(Math.sin(o.phase)) : 0) - (o.hop || 0);
        var fit = o.fit || {}, ex = fit.extra, pp = o.pop || {};
        var boots = ex && ex.at === 'feet' ? ex : null, held = ex && ex.at === 'paw';
        var t = o.t || 0, k, i;
        c.save();
        c.translate(x, y); c.scale(s, s);
        c.lineJoin = 'round'; c.lineCap = 'round';
        oval(c, 56, 87.5, 30, 3.2, 0, 'rgba(15,23,42,.2)');
        c.translate(0, bob);
        /* the far legs */
        leg(c, 30, 35, 34, sw, look.dark, false, o.bad ? null : boots);
        leg(c, 72, 78, 76, -sw, look.dark, false, boots);
        /* the tail */
        c.save();
        c.translate(26, 52); c.rotate(-0.1 + Math.sin(t * (DOG ? 9 : 2.6)) * (DOG ? 0.16 : 0.1)); c.translate(-26, -52);
        if (DOG) {
            line(c, 'M27 48C20 44 16 37 15 30', OL, 11.5); line(c, 'M27 48C20 44 16 37 15 30', look.tail, 7.6);
        } else {
            line(c, 'M27 52C12 46 8 30 15 20c3-4 8-3 7 2', OL, 9.6); line(c, 'M27 52C12 46 8 30 15 20c3-4 8-3 7 2', look.tail, 5.8);
            c.lineCap = 'butt'; c.setLineDash([3, 7]); line(c, 'M27 52C12 46 8 30 15 20', look.stripe, 5.8); c.setLineDash([]); c.lineCap = 'round';
            line(c, 'M15 20c3-4 8-3 7 2', look.cream, 5.8);
        }
        c.restore();
        /* the body */
        P(c, BODY, furG, 2);
        if (look.calico) {
            c.save(); c.clip(pth(BODY));
            P(c, 'M20 44c4-7 13-10 21-8 3 5 2 11-3 14-6 3-13 3-18 0z', '#f39a3c', 0);
            P(c, 'M50 33h13c2 5 0 10-6 11-5 1-9-3-8-8z', '#3d3a3c', 0);
            P(c, 'M58 66c1-6 9-9 17-7 4 2 4 6 2 9z', '#f39a3c', 0);
            c.restore();
        }
        P(c, 'M40 62c8 3 22 3 30 0-2 2-6 3-15 3s-13-1-15-3z', look.cream, 0);
        P(c, 'M76 45c5 2 8 6 7 12l-2-1 .5 3-2.5-1-.5 3c-3-4-4-11-2.5-16z', look.cream, 0);
        if (!DOG && !look.calico) line(c, 'M41 37q3.5 6 1.5 12M50 35.6q3.5 7 1.5 13M59 35.8q3.5 6.5 1.5 12.5M67 37q2.5 5 1 10', look.stripe, 2.6);
        /* the near legs: the front one is raised when it holds something */
        leg(c, 36, 41, 40, -sw, legG, true, boots);
        leg(c, 66, 72, 70, held ? -1.08 + (o.wave || 0) : sw, legG, true, o.bad ? null : boots);
        /* the body piece, over the tops of the legs */
        if (fit.body) {
            k = 1 + (pp.body || 0) * 0.16;
            c.save();
            c.translate(54.5, 50); c.scale(o.bad ? -k : k, k); c.translate(-54.5, -50);
            fit.body.draw(c, ERA[fit.body.era]);
            c.restore();
        }
        if (ex && ex.at === 'side') {
            k = 1 + (pp.extra || 0) * 0.2;
            c.save(); c.translate(57, 52); c.rotate(o.bad ? 0.9 : -0.95); c.scale(k, k); ex.draw(c, ERA[ex.era]); c.restore();
        }
        /* the head */
        c.save();
        c.translate(HEADX, HEADY + (walking ? 0.8 * Math.sin(o.phase * 2) : 0));
        if (DOG) {
            P(c, DOGHEAD, headG, 1.8);
        } else {
            P(c, 'M-16-5l2-22q6 5 12 12zM2-15q6-7 12-12l2 22z', earG, 1.8);
            if (look.calico) P(c, 'M-16-5l2-22q6 5 12 12z', '#f39a3c', 1.8);
            P(c, 'M-13.5-9l1-13q4 3.6 7.5 7.5zM5-14.5q3.5-3.9 7.5-7.5l1 13z', '#ffaebf', 0);
            line(c, 'M-11.5-13.5l-2.5-4.5M-9.5-12.5l-1-4.5M11.5-13.5l2.5-4.5M9.5-12.5l1-4.5', look.tuft, 1.1);
            P(c, CATHEAD, headG, 1.8);
            if (look.calico) {
                c.save(); c.clip(pth(CATHEAD));
                P(c, 'M-20 2c-1-10 6-18 16-18 2 5 1 10-2 13-2 2-3 5-3 9-4 2-9 1-11-4z', '#f39a3c', 0);
                P(c, 'M5-17c6 0 12 3 15 8-3 2-8 2-11-1-2 0-4-2-4-7z', '#3d3a3c', 0);
                c.restore();
            } else {
                line(c, 'M-6-15q1 5 0 8M0-15.6v7M6-15q-1 5 0 8M-18 2h5M-17.5 5.5h4M18 2h-5M17.5 5.5h-4', look.stripe, 2.2);
            }
        }
        P(c, 'M1 4c-3-2-9-1-9.5 3.5-.4 3.4 3 5.5 6 5 2-.3 3-1.4 3.5-2.4.5 1 1.5 2.1 3.5 2.4 3 .5 6.4-1.6 6-5C10 3 4 2 1 4z', look.cream, 0);
        if (DOG) {
            P(c, 'M-9-14C-18-16-24-9-24 1c0 7 2 12 6 12 3 0 4-4 4.5-9 .5-6 2-11 4.5-18z', look.ear, 1.2);
            P(c, 'M10-14C19-16 25-9 25 1c0 7-2 12-6 12-3 0-4-4-4.5-9-.5-6-2-11-4.5-18z', look.ear, 1.2);
        }
        if (o.face === 'happy') {
            line(c, 'M-11-.5q4-5 8 0M4-.5q4-5 8 0', OL, 1.8);
        } else {
            var blink = o.face !== 'oops' && (t % 4.2) > 4.05;
            c.save();
            if (blink) { c.translate(0, -1.5); c.scale(1, 0.12); c.translate(0, 1.5); }
            if (o.face === 'oops') { c.translate(0.5, -1.5); c.scale(1.12, 1.12); c.translate(-0.5, 1.5); }
            if (DOG) {
                c.globalAlpha = 0.8; line(c, o.face === 'oops' ? 'M-10.5-9.6q3.5-1 7 1.6M4.5-8q3.5-2.6 7-1.6' : 'M-10.5-7.8q3.5-2.4 7 0M4.5-7.8q3.5-2.4 7 0', look.dark, 1.6); c.globalAlpha = 1;
                oval(c, -6.8, -1.2, 3.5, 3.9, 0, '#2b1d12'); oval(c, 7.8, -1.2, 3.5, 3.9, 0, '#2b1d12');
                dot(c, -5.6, -2.6, 1.35, '#fff'); dot(c, 9, -2.6, 1.35, '#fff');
                dot(c, -7.8, 0.6, 0.6, 'rgba(255,255,255,.7)'); dot(c, 6.8, 0.6, 0.6, 'rgba(255,255,255,.7)');
            } else {
                oval(c, -7, -1.5, 5, 5.8, 0, '#fff', 1.1); oval(c, 8, -1.5, 5, 5.8, 0, '#fff', 1.1);
                oval(c, -6.4, -1.2, 4, 4.8, 0, look.iris); oval(c, 8.6, -1.2, 4, 4.8, 0, look.iris);
                oval(c, -6.2, -1, 1.9, o.face === 'oops' ? 2.2 : 3.2, 0, '#1f1610'); oval(c, 8.8, -1, 1.9, o.face === 'oops' ? 2.2 : 3.2, 0, '#1f1610');
                dot(c, -4.7, -3.5, 1.5, '#fff'); dot(c, 10.3, -3.5, 1.5, '#fff');
                dot(c, -7.6, 0.9, 0.7, '#fff'); dot(c, 7.4, 0.9, 0.7, '#fff');
            }
            c.restore();
        }
        if (o.face === 'happy' || o.face === 'oops') {
            c.globalAlpha = 0.75; oval(c, -12, 7, 3.2, 1.9, 0, '#ffaebf'); oval(c, 14, 7, 3.2, 1.9, 0, '#ffaebf'); c.globalAlpha = 1;
        }
        if (DOG) {
            P(c, 'M-1.2 9.6h4.4v2.6c0 1.6-1 2.6-2.2 2.6s-2.2-1-2.2-2.6z', '#f07a8a', 0.9);
            line(c, 'M1 6.8v1.2q-1.6 2.6-3.8 1.2M1 8q1.6 2.6 3.8 1.2', OL, 1.1);
            P(c, 'M-3 3.6c0-1.5 1.8-2.2 4-2.2s4 .7 4 2.2c0 1.7-2 3.4-4 3.4s-4-1.7-4-3.4z', look.nose, 0);
        } else {
            P(c, 'M-1 4.2h4c0 1.3-1 2.2-2 2.6-1-.4-2-1.3-2-2.6z', '#ff8fa3', 0.9);
            line(c, 'M1 6.8v1.2q-1.6 2.6-3.8 1.2M1 8q1.6 2.6 3.8 1.2', OL, 1.1);
            line(c, 'M10 6.5l15-2.5M10 8.5l15 1M10 10.5l13 3.5M-8 6.5l-14-2.5M-8 8.5l-14 1M-8 10.5l-12 3.5', look.whisker, 0.75);
        }
        if (o.face === 'oops') P(c, 'M19-13c1.6 2.4 2.6 4 2.6 5.4a2.6 2.6 0 0 1-5.2 0c0-1.4 1-3 2.6-5.4z', '#bfe6ff', 0.8, '#4a8fc0');
        if (fit.head) {
            k = 1 + (pp.head || 0) * 0.22;
            c.save();
            if (o.bad) { c.translate(5, -1); c.rotate(0.42); }
            c.translate(0, -13); c.scale(k, k); c.translate(0, 13);
            fit.head.draw(c, ERA[fit.head.era]);
            c.restore();
        }
        c.restore();
        /* a scarf sits under the chin; something held sits in the raised paw */
        if (ex && ex.at === 'neck') {
            k = 1 + (pp.extra || 0) * 0.2;
            c.save(); c.translate(80, 56); c.scale(k, k); if (o.bad) c.rotate(-0.5); c.translate(-80, -56); ex.draw(c, ERA[ex.era]); c.restore();
        }
        if (held) {
            k = 1 + (pp.extra || 0) * 0.22;
            i = -1.08 + (o.wave || 0);
            c.save();
            c.translate(70 - 28 * Math.sin(i), 56 + 28 * Math.cos(i));
            c.rotate(0.3 + (o.wave || 0) * 1.5 + (o.bad ? 2.4 : 0)); c.scale(k, k);
            ex.draw(c, ERA[ex.era]);
            c.restore();
        }
        c.restore();
    }
