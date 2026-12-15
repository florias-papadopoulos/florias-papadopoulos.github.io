
    /* ---------- the backdrop above the horizon: sky, the era's motif, the stands with their lights ----------
       Painted once per era into a canvas (two are kept: the era the pet is in and the next one, which fades in as its
       gate comes near). */
    function standsTop(x, hs) { var u = (x - CX) / (W / 2); return HOR - hs * (1 + 0.45 * u * u); }
    function bPuff(b, x, y, r, col) {
        b.fillStyle = col;
        b.beginPath(); b.ellipse(x, y, r, r * 0.42, 0, 0, TAU); b.fill();
        b.beginPath(); b.ellipse(x - r * 0.45, y - r * 0.2, r * 0.42, r * 0.34, 0, 0, TAU); b.fill();
        b.beginPath(); b.ellipse(x + r * 0.3, y - r * 0.32, r * 0.5, r * 0.42, 0, 0, TAU); b.fill();
    }
    function bHeart(b, x, y, s, col) {
        b.fillStyle = col; b.beginPath(); b.moveTo(x, y + s * 0.9);
        b.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.8, y - s * 1.3, x, y - s * 0.5);
        b.bezierCurveTo(x + s * 0.8, y - s * 1.3, x + s * 1.6, y - s * 0.1, x, y + s * 0.9); b.fill();
    }
    function bPine(b, x, base, h, col) {
        b.fillStyle = col;
        for (var i = 0; i < 3; i++) {
            var y0 = base - h * (0.12 + i * 0.26), w = h * (0.3 - i * 0.06);
            b.beginPath(); b.moveTo(x - w, y0); b.lineTo(x, y0 - h * 0.42); b.lineTo(x + w, y0); b.closePath(); b.fill();
        }
        b.fillRect(x - h * 0.03, base - h * 0.14, h * 0.06, h * 0.14);
    }
    var MOTIF = {
        butterfly: function (b, E, top) {
            for (var i = 0; i < 9; i++) {
                var x = sr() * W, y = top + sr() * (HOR * 0.5), s = 5 + sr() * 7, a = sr() * 0.8 - 0.4;
                b.save(); b.translate(x, y); b.rotate(a); b.globalAlpha = 0.75;
                b.fillStyle = i % 2 ? '#eaffc9' : '#f3e3a3';
                b.beginPath(); b.ellipse(-s * 0.5, -s * 0.2, s * 0.5, s * 0.36, 0.5, 0, TAU); b.ellipse(s * 0.5, -s * 0.2, s * 0.5, s * 0.36, -0.5, 0, TAU); b.fill();
                b.beginPath(); b.ellipse(-s * 0.36, s * 0.3, s * 0.34, s * 0.26, -0.5, 0, TAU); b.ellipse(s * 0.36, s * 0.3, s * 0.34, s * 0.26, 0.5, 0, TAU); b.fill();
                b.restore();
            }
        },
        sparkle: function (b, E, top) {
            for (var i = 0; i < 34; i++) {
                var x = sr() * W, y = top + sr() * (HOR * 0.62), r = 2 + sr() * 6;
                b.globalAlpha = 0.45 + sr() * 0.5; b.fillStyle = i % 3 ? '#fff3c0' : '#ffffff';
                starPath(b, x, y, r, 4, 0.28, 0); b.fill();
            }
            b.globalAlpha = 1;
        },
        petal: function (b, E, top) {
            for (var i = 0; i < 30; i++) {
                var x = sr() * W, y = top + sr() * (HOR * 0.62), r = 3 + sr() * 4;
                b.globalAlpha = 0.5 + sr() * 0.4; b.fillStyle = i % 3 ? '#e2c4f5' : '#f6ecff';
                b.beginPath(); b.ellipse(x, y, r, r * 0.5, sr() * 3, 0, TAU); b.fill();
            }
            b.globalAlpha = 1;
        },
        leaves: function (b, E, top) {
            var cols = ['#e8703a', '#f0a23c', '#c0262d', '#f3c26a'];
            for (var i = 0; i < 26; i++) {
                var x = sr() * W, y = top + sr() * (HOR * 0.62), r = 4 + sr() * 5;
                b.globalAlpha = 0.6 + sr() * 0.35; b.fillStyle = cols[i % 4];
                b.beginPath(); b.ellipse(x, y, r, r * 0.45, sr() * 3, 0, TAU); b.fill();
            }
            b.globalAlpha = 1;
        },
        gulls: function (b, E, top) {
            var i, x, y, s;
            for (i = 0; i < 5; i++) bPuff(b, sr() * W, top + 10 + sr() * (HOR * 0.4), 26 + sr() * 30, 'rgba(255,255,255,.85)');
            b.strokeStyle = '#12314a'; b.lineWidth = 1.6; b.lineCap = 'round';
            for (i = 0; i < 6; i++) {
                x = sr() * W; y = top + 6 + sr() * (HOR * 0.45); s = 5 + sr() * 5;
                b.beginPath(); b.moveTo(x - s, y); b.quadraticCurveTo(x - s * 0.5, y - s * 0.7, x, y); b.quadraticCurveTo(x + s * 0.5, y - s * 0.7, x + s, y); b.stroke();
            }
        },
        lasers: function (b, E, top) {
            b.lineWidth = 1.2;
            for (var i = 0; i < 9; i++) {
                var a = -1.25 + i * 0.3125 + (sr() - 0.5) * 0.1;
                b.strokeStyle = i % 2 ? 'rgba(88,214,138,.4)' : 'rgba(201,206,212,.26)';
                b.beginPath(); b.moveTo(CX, HOR); b.lineTo(CX + Math.sin(a) * H, HOR - Math.cos(a) * H); b.stroke();
            }
            b.fillStyle = '#c9ced4';
            for (i = 0; i < 26; i++) { b.globalAlpha = 0.3 + sr() * 0.5; b.fillRect(sr() * W, top + sr() * HOR * 0.5, 1.3, 1.3); }
            b.globalAlpha = 1;
        },
        clouds: function (b, E, top) {
            var cols = ['rgba(255,255,255,.8)', 'rgba(190,225,255,.85)', 'rgba(255,246,190,.85)'], i;
            for (i = 0; i < 6; i++) bPuff(b, sr() * W, top + 12 + sr() * (HOR * 0.42), 24 + sr() * 28, cols[i % 3]);
            for (i = 0; i < 8; i++) { b.globalAlpha = 0.75; bHeart(b, sr() * W, top + 8 + sr() * (HOR * 0.55), 4 + sr() * 4, i % 2 ? '#ffffff' : '#e85f9c'); }
            b.globalAlpha = 1;
        },
        pines: function (b, E, top, hs) {
            var i, x;
            for (i = 0; i < 16; i++) { x = (i + sr()) / 16 * W; bPine(b, x, standsTop(x, hs) + 6, HOR * (0.2 + sr() * 0.12), 'rgba(96,108,102,.55)'); }
            b.fillStyle = 'rgba(230,233,228,.45)'; b.fillRect(0, HOR - hs * 2.4, W, hs * 0.8);
            for (i = 0; i < 9; i++) {
                x = (i + sr()) / 9 * W;
                if (Math.abs(x - CX) < W * 0.12) continue;
                bPine(b, x, standsTop(x, hs) + 8, HOR * (0.34 + sr() * 0.16), '#3a4741');
            }
        },
        willow: function (b, E, top, hs) {
            var gr = b.createRadialGradient(CX, HOR - hs, 4, CX, HOR - hs, HOR * 0.55);
            gr.addColorStop(0, 'rgba(255,226,160,.75)'); gr.addColorStop(1, 'rgba(255,226,160,0)');
            b.fillStyle = gr; b.fillRect(0, 0, W, HOR);
            b.lineCap = 'round';
            for (var s = 0; s < 2; s++) {
                var x = s ? W * 0.84 + sr() * W * 0.06 : W * 0.1 + sr() * W * 0.06, base = standsTop(x, hs) + 6, h = HOR * 0.56;
                b.strokeStyle = '#3a2110'; b.lineWidth = Math.max(4, h * 0.07);
                b.beginPath(); b.moveTo(x, base); b.quadraticCurveTo(x + (s ? -6 : 6), base - h * 0.5, x, base - h * 0.74); b.stroke();
                b.lineWidth = 1.6; b.strokeStyle = 'rgba(92,70,26,.85)';
                for (var i = 0; i < 16; i++) {
                    var a = (i / 15 - 0.5) * 2.6, tx = x + Math.sin(a) * h * 0.5, ty = base - h * 0.74 - Math.cos(a) * h * 0.2;
                    b.beginPath(); b.moveTo(x, base - h * 0.74); b.quadraticCurveTo(tx, ty - h * 0.1, tx + Math.sin(a) * 6, ty + h * (0.36 + sr() * 0.2)); b.stroke();
                }
            }
        },
        moon: function (b, E, top) {
            b.fillStyle = '#ffffff';
            for (var i = 0; i < 60; i++) { b.globalAlpha = 0.35 + sr() * 0.6; var r = sr() < 0.15 ? 1.8 : 1.1; b.fillRect(sr() * W, top + sr() * HOR * 0.7, r, r); }
            b.globalAlpha = 1;
            var mx = W * 0.78, my = top + Math.max(26, HOR * 0.2), mr = Math.max(13, Math.min(30, HOR * 0.13));
            b.fillStyle = 'rgba(245,233,176,.16)'; b.beginPath(); b.arc(mx, my, mr * 1.7, 0, TAU); b.fill();
            b.fillStyle = '#f5e9b0'; b.beginPath(); b.arc(mx, my, mr, 0, TAU); b.fill();
            b.fillStyle = E.sky[0]; b.globalAlpha = 0.93; b.beginPath(); b.arc(mx - mr * 0.45, my - mr * 0.2, mr * 0.88, 0, TAU); b.fill();
            b.globalAlpha = 1;
        },
        pages: function (b, E, top) {
            var i, x, y;
            for (i = 0; i < 9; i++) {
                x = sr() * W; y = top + 8 + sr() * (HOR * 0.5);
                b.save(); b.translate(x, y); b.rotate(sr() * 1.4 - 0.7); b.globalAlpha = 0.8;
                b.fillStyle = '#fffaf0'; b.fillRect(-7, -9, 14, 18);
                b.strokeStyle = '#8a7a62'; b.lineWidth = 1; b.strokeRect(-7, -9, 14, 18);
                b.beginPath(); b.moveTo(-4, -4); b.lineTo(4, -4); b.moveTo(-4, 0); b.lineTo(4, 0); b.moveTo(-4, 4); b.lineTo(1, 4); b.stroke();
                b.restore();
            }
            b.fillStyle = 'rgba(58,48,38,.5)';
            for (i = 0; i < 12; i++) { b.beginPath(); b.arc(sr() * W, top + sr() * HOR * 0.6, 1 + sr() * 2.4, 0, TAU); b.fill(); }
        },
        marquee: function (b, E, top) {
            var i, j, x, y, n = Math.max(2, Math.round(W / 260));
            for (j = 0; j < 2; j++) for (i = 0; i <= n * 12; i++) {
                x = i / (n * 12) * W; y = top + 12 + j * 20 + Math.abs(Math.sin(i / 12 * Math.PI)) * (16 + j * 6);
                b.fillStyle = (i + j) % 2 ? '#fff5d0' : '#7fd6c2';
                b.beginPath(); b.arc(x, y, 2.2, 0, TAU); b.fill();
            }
        }
    };
    function buildBackdrop(c, e) {
        var E = ERAS[e], w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round((HOR + 1) * dpr));
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        var b = c.getContext('2d'), hs = Math.max(16, HOR * 0.17), i, x, y, top = Math.min(84, HOR * 0.45);
        b.setTransform(dpr, 0, 0, dpr, 0, 0);
        b.globalAlpha = 1;
        var gr = b.createLinearGradient(0, 0, 0, HOR);
        gr.addColorStop(0, E.sky[0]); gr.addColorStop(1, E.sky[1]);
        b.fillStyle = gr; b.fillRect(0, 0, W, HOR + 1);
        seed(e * 977 + 11);
        MOTIF[E.motif](b, E, top, hs);
        /* the stands: a dark bowl, higher at the sides, full of small lights */
        b.globalAlpha = 1;
        b.fillStyle = E.stands;
        b.beginPath(); b.moveTo(0, HOR + 1); b.lineTo(0, standsTop(0, hs));
        b.quadraticCurveTo(CX, standsTop(CX, hs) * 2 - standsTop(0, hs), W, standsTop(W, hs));
        b.lineTo(W, HOR + 1); b.closePath(); b.fill();
        b.strokeStyle = E.rail; b.globalAlpha = 0.55; b.lineWidth = 1.5;
        b.beginPath(); b.moveTo(0, standsTop(0, hs));
        b.quadraticCurveTo(CX, standsTop(CX, hs) * 2 - standsTop(0, hs), W, standsTop(W, hs)); b.stroke();
        b.globalAlpha = 0.16; b.lineWidth = 1;                /* two tiers */
        for (i = 1; i < 3; i++) {
            y = hs * i * 0.34;
            b.beginPath(); b.moveTo(0, standsTop(0, hs) + y * 1.2);
            b.quadraticCurveTo(CX, (standsTop(CX, hs) + y) * 2 - standsTop(0, hs) - y * 1.2, W, standsTop(W, hs) + y * 1.2); b.stroke();
        }
        var n = Math.round(W * 0.7);
        for (i = 0; i < n; i++) {
            x = sr() * W; y = standsTop(x, hs) + 3 + sr() * (HOR - standsTop(x, hs) - 3);
            b.globalAlpha = 0.35 + sr() * 0.65; b.fillStyle = E.crowd[i % E.crowd.length];
            b.fillRect(x, y, sr() < 0.2 ? 2 : 1.3, sr() < 0.2 ? 2 : 1.3);
        }
        /* a glow where the catwalk ends */
        b.globalAlpha = 1;
        gr = b.createRadialGradient(CX, HOR, 1, CX, HOR, hs * 0.9);
        gr.addColorStop(0, E.dark ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.65)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        b.fillStyle = gr; b.fillRect(CX - hs, HOR - hs, hs * 2, hs + 1);
    }

    /* the spotlights sweeping the sky, drawn every frame */
    function drawBeams(e, alpha) {
        var E = ERAS[e], n = W > 700 ? 6 : 4, hs = Math.max(16, HOR * 0.17), i, x, a, sw;
        g.fillStyle = E.beam;
        for (i = 0; i < n; i++) {
            x = (i + 0.5) / n * W;
            sw = api.reducedMotion ? 0 : Math.sin(time * (0.5 + i * 0.07) + i * 2.1) * 0.35;
            a = (x - CX) / W * 0.9 + sw;
            g.globalAlpha = alpha * (E.motif === 'marquee' ? 0.2 : E.dark ? 0.16 : 0.12);
            g.beginPath(); g.moveTo(x - 3, standsTop(x, hs) + 4); g.lineTo(x + 3, standsTop(x, hs) + 4);
            g.lineTo(x + Math.sin(a) * HOR * 1.3 + HOR * 0.13, standsTop(x, hs) - Math.cos(a) * HOR * 1.3);
            g.lineTo(x + Math.sin(a) * HOR * 1.3 - HOR * 0.13, standsTop(x, hs) - Math.cos(a) * HOR * 1.3);
            g.closePath(); g.fill();
        }
        g.globalAlpha = 1;
    }

    /* the crowd on the floor beside the catwalk: wristband lights, spread once and reused as the run goes on */
    var crowd = [], CROWD_Z = 64;
    function placeCrowd() {
        var n = clamp(Math.round(W * H / 1900), 130, 300), i, d;
        seed(4242);
        crowd.length = 0;
        for (i = 0; i < n; i++) {
            d = sr();
            crowd.push({ x: (i % 2 ? 1 : -1) * (CWH + 0.45 + d * d * 15), z: sr() * CROWD_Z, c: i % 3, ph: sr() * TAU, y: 0.35 + sr() * 0.35 });
        }
    }
