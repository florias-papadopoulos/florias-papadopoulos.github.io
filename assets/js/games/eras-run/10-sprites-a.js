
    /* ---------- hazard sprites: a small drawing kit, then eras 1 to 6 ----------
       Every era paints three sprites once: low (jump over it), block (fills a lane, steer around it) and high (a bar
       across the whole catwalk, slide under it). They are painted in lane widths with y up and the origin on the ground
       in the middle. Outlines use the era's ink; makeSprite then adds an edge in the era's halo colour all around, so
       a hazard stands out on any floor. */
    var PPU = 150, sg = null, INK = '#000', LW = 0.04;
    function fin(fill, lw) {
        if (fill) { sg.fillStyle = fill; sg.fill(); }
        if (lw !== 0) { sg.lineWidth = lw || LW; sg.strokeStyle = INK; sg.stroke(); }
    }
    function box(x, y, w, h, r, fill, lw) {
        r = Math.min(r || 0, w / 2, h / 2);
        sg.beginPath();
        sg.moveTo(x + r, y); sg.lineTo(x + w - r, y); sg.quadraticCurveTo(x + w, y, x + w, y + r);
        sg.lineTo(x + w, y + h - r); sg.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        sg.lineTo(x + r, y + h); sg.quadraticCurveTo(x, y + h, x, y + h - r);
        sg.lineTo(x, y + r); sg.quadraticCurveTo(x, y, x + r, y);
        sg.closePath();
        fin(fill, lw);
    }
    function oval(cx, cy, rx, ry, fill, lw, rot) { sg.beginPath(); sg.ellipse(cx, cy, rx, ry, rot || 0, 0, TAU); fin(fill, lw); }
    function poly(p, fill, lw) {
        sg.beginPath(); sg.moveTo(p[0], p[1]);
        for (var i = 2; i < p.length; i += 2) sg.lineTo(p[i], p[i + 1]);
        sg.closePath();
        fin(fill, lw);
    }
    /* an open line in a colour of its own; smooth when asked (through the midpoints) */
    function line(p, col, lw, smooth) {
        var i;
        sg.beginPath(); sg.moveTo(p[0], p[1]);
        if (smooth && p.length > 4) {
            for (i = 2; i < p.length - 2; i += 2) sg.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
            sg.lineTo(p[p.length - 2], p[p.length - 1]);
        } else for (i = 2; i < p.length; i += 2) sg.lineTo(p[i], p[i + 1]);
        sg.lineWidth = lw || LW; sg.strokeStyle = col; sg.stroke();
    }
    /* the same with an ink edge around it (ropes, stems, snakes) */
    function cord(p, col, lw, smooth) { line(p, INK, lw + 0.06, smooth); line(p, col, lw, smooth); }
    /* ovals that melt into one shape with one outline (clouds, mounds, moss): each is [cx, cy, rx, ry] */
    function puffs(list, fill) {
        var i, o;
        for (i = 0; i < list.length; i++) { o = list[i]; sg.beginPath(); sg.ellipse(o[0], o[1], o[2], o[3], 0, 0, TAU); sg.lineWidth = LW * 2; sg.strokeStyle = INK; sg.stroke(); }
        for (i = 0; i < list.length; i++) { o = list[i]; sg.beginPath(); sg.ellipse(o[0], o[1], o[2], o[3], 0, 0, TAU); sg.fillStyle = fill; sg.fill(); }
    }
    /* a heart about 1.86 s wide, from cy - 0.9 s up to cy + 0.75 s */
    function heart(cx, cy, s, fill, lw) {
        sg.beginPath(); sg.moveTo(cx, cy - s * 0.9);
        sg.bezierCurveTo(cx - s * 1.6, cy + s * 0.1, cx - s * 0.8, cy + s * 1.3, cx, cy + s * 0.5);
        sg.bezierCurveTo(cx + s * 0.8, cy + s * 1.3, cx + s * 1.6, cy + s * 0.1, cx, cy - s * 0.9);
        fin(fill, lw);
    }
    /* a star with n points; inner: how deep the notches go */
    function starPath(c, cx, cy, r, n, inner, rot) {
        c.beginPath();
        for (var i = 0; i < n * 2; i++) {
            var a = (rot || 0) + i * Math.PI / n, rr = i % 2 ? r * inner : r;
            if (i) c.lineTo(cx + Math.sin(a) * rr, cy + Math.cos(a) * rr); else c.moveTo(cx + Math.sin(a) * rr, cy + Math.cos(a) * rr);
        }
        c.closePath();
    }
    function star5(cx, cy, r, fill, lw) { starPath(sg, cx, cy, r, 5, 0.46, 0); fin(fill, lw); }
    function spark4(cx, cy, r, fill, lw) { starPath(sg, cx, cy, r, 4, 0.3, 0); fin(fill, lw); }
    function bfly(cx, cy, s, a, b) {
        oval(cx - s * 0.5, cy + s * 0.28, s * 0.5, s * 0.4, a, 0.03, -0.5); oval(cx + s * 0.5, cy + s * 0.28, s * 0.5, s * 0.4, a, 0.03, 0.5);
        oval(cx - s * 0.38, cy - s * 0.34, s * 0.36, s * 0.3, b, 0.03, 0.5); oval(cx + s * 0.38, cy - s * 0.34, s * 0.36, s * 0.3, b, 0.03, -0.5);
        oval(cx - s * 0.5, cy + s * 0.3, s * 0.16, s * 0.13, b, 0, -0.5); oval(cx + s * 0.5, cy + s * 0.3, s * 0.16, s * 0.13, b, 0, 0.5);
        oval(cx, cy, s * 0.09, s * 0.45, INK, 0);
    }
    function flower(cx, cy, r, fill, mid) {
        for (var i = 0; i < 5; i++) { var a = i / 5 * TAU + 0.3; oval(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6, r * 0.52, r * 0.52, fill, 0.025); }
        oval(cx, cy, r * 0.34, r * 0.34, mid, 0.02);
    }
    /* a crescent with its horns up: r the outer radius, the lowest point at cy - r */
    function crescent(cx, cy, r, fill, lw) {
        sg.beginPath();
        sg.arc(cx, cy, r, 2.653, 6.772, false);
        sg.arc(cx, cy + r * 0.47, r * 0.882, 6.2832, 3.1416, true);
        sg.closePath();
        fin(fill, lw);
    }
    /* the two posts that carry a high bar */
    function posts(col) { box(-1.8, 0, 0.1, 1.56, 0.02, col); box(1.7, 0, 0.1, 1.56, 0.02, col); }
    /* a stage lamp hanging from a bar at (x, y) */
    function lamp(x, y, body, lens) {
        line([x, y, x, y - 0.1], INK, 0.05);
        poly([x - 0.12, y - 0.1, x + 0.12, y - 0.1, x + 0.18, y - 0.44, x - 0.18, y - 0.44], body);
        oval(x, y - 0.44, 0.18, 0.06, lens, 0.03);
    }

    function makeSprite(wu, hu, E, paint) {
        var m = 0.08, c = document.createElement('canvas');
        c.width = Math.round((wu + 2 * m) * PPU); c.height = Math.round((hu + 2 * m) * PPU);
        sg = c.getContext('2d'); INK = E.ink;
        sg.setTransform(PPU, 0, 0, -PPU, (wu / 2 + m) * PPU, (hu + m) * PPU);
        sg.lineJoin = 'round'; sg.lineCap = 'round';
        paint(E);
        /* the edge: the shape in one colour, stamped all around, under the painting */
        var sil = document.createElement('canvas');
        sil.width = c.width; sil.height = c.height;
        var s2 = sil.getContext('2d');
        s2.drawImage(c, 0, 0);
        s2.globalCompositeOperation = 'source-in'; s2.fillStyle = E.halo; s2.fillRect(0, 0, c.width, c.height);
        var out = document.createElement('canvas');
        out.width = c.width; out.height = c.height;
        var o = out.getContext('2d'), r = 0.03 * PPU;
        for (var a = 0; a < 12; a++) o.drawImage(sil, Math.cos(a / 12 * TAU) * r, Math.sin(a / 12 * TAU) * r);
        o.drawImage(c, 0, 0);
        sg = null;
        return { c: out, w: wu + 2 * m, h: hu + 2 * m, m: m };
    }
    var SPR = [];
    function sprites(e) {
        if (!SPR[e]) {
            var E = ERAS[e], P = PAINT[e];
            SPR[e] = { low: makeSprite(1.1, 0.74, E, P.low), block: makeSprite(1.16, 2.06, E, P.block), high: makeSprite(3.8, 1.72, E, P.high) };
        }
        return SPR[e];
    }

    var PAINT = [];
    /* 1 Debut: a cowboy boot, hay bales with a butterfly, a garland of butterflies */
    PAINT[0] = {
        low: function () {
            poly([-0.3, 0.62, -0.16, 0.55, -0.02, 0.62, 0.02, 0.3, 0.3, 0.2, 0.43, 0.1, 0.4, 0.03, -0.06, 0.03, -0.08, 0, -0.28, 0, -0.28, 0.2], '#8f5b34');
            line([-0.27, 0.05, 0.4, 0.05], '#4a2f1b', 0.035);
            line([0.2, 0.22, 0.28, 0.07], INK, 0.02);
            line([-0.26, 0.5, -0.16, 0.44, -0.05, 0.5], '#f3e3a3', 0.025, true);
            bfly(-0.14, 0.3, 0.09, '#4f9d69', '#bfe6a8');
        },
        block: function () {
            box(-0.44, 0, 0.88, 0.76, 0.07, '#e3c468'); box(-0.38, 0.76, 0.76, 0.68, 0.07, '#ecd07a');
            var i;
            for (i = 0; i < 7; i++) { line([-0.34 + i * 0.11, 0.12 + (i % 3) * 0.08, -0.3 + i * 0.11, 0.3 + (i % 3) * 0.08], '#c9a544', 0.02); line([-0.3 + i * 0.1, 0.9 + (i % 2) * 0.12, -0.27 + i * 0.1, 1.08 + (i % 2) * 0.12], '#cfae52', 0.02); }
            line([-0.2, 0.02, -0.2, 0.74], '#9a6b2c', 0.045); line([0.2, 0.02, 0.2, 0.74], '#9a6b2c', 0.045);
            line([-0.16, 0.78, -0.16, 1.42], '#9a6b2c', 0.045); line([0.16, 0.78, 0.16, 1.42], '#9a6b2c', 0.045);
            bfly(0.04, 1.68, 0.22, '#4f9d69', '#bfe6a8');
        },
        high: function () {
            posts('#8a6a44');
            cord([-1.74, 1.5, 0, 1.4, 1.74, 1.5], '#c9b089', 0.03, true);
            var i, x, cols = ['#4f9d69', '#f3e3a3', '#63c184', '#e9b85a', '#4f9d69'];
            for (i = 0; i < 6; i++) { x = -1.4 + i * 0.56; poly([x - 0.09, 1.44, x + 0.09, 1.44, x, 1.22], i % 2 ? '#f3e3a3' : '#4f9d69', 0.03); }
            for (i = 0; i < 5; i++) { x = (i - 2) * 0.62; line([x, 1.42, x, 1.2], INK, 0.025); bfly(x, 1.02, 0.28, cols[i], i % 2 ? '#4f9d69' : '#eaffc9'); }
        }
    };
    /* 2 Fearless: a guitar case, an amp with fringe, a curtain of gold fringe */
    PAINT[1] = {
        low: function () {
            box(0.06, 0.1, 0.42, 0.2, 0.05, '#3b2a1a'); box(0.38, 0.07, 0.12, 0.26, 0.05, '#3b2a1a');
            oval(-0.14, 0.2, 0.32, 0.2, '#3b2a1a');
            box(0.0, 0.115, 0.2, 0.17, 0, '#3b2a1a', 0);
            line([-0.44, 0.2, 0.48, 0.2], '#d9a827', 0.03);
            box(-0.24, 0.15, 0.07, 0.1, 0.01, '#f1d06b', 0.02); box(0.18, 0.15, 0.07, 0.1, 0.01, '#f1d06b', 0.02);
            cord([-0.1, 0.4, -0.02, 0.48, 0.06, 0.4], '#8a6a1e', 0.03, true);
            spark4(-0.3, 0.3, 0.07, '#fff3c0', 0.015);
        },
        block: function () {
            box(-0.44, 0, 0.88, 1.2, 0.05, '#2e2217');
            box(-0.36, 0.1, 0.72, 0.84, 0.03, '#d9a827');
            var i;
            for (i = 1; i < 7; i++) line([-0.34, 0.1 + i * 0.12, 0.34, 0.1 + i * 0.12], '#b98a1a', 0.02);
            spark4(0, 0.52, 0.24, '#fff3c0', 0.03);
            box(-0.38, 1.0, 0.76, 0.13, 0.02, '#f1d06b');
            for (i = 0; i < 4; i++) oval(-0.24 + i * 0.16, 1.065, 0.035, 0.035, '#2e2217', 0);
            box(-0.38, 1.2, 0.76, 0.4, 0.05, '#2e2217');
            box(-0.3, 1.3, 0.6, 0.16, 0.02, '#d9a827');
            for (i = 0; i < 5; i++) oval(-0.2 + i * 0.1, 1.38, 0.03, 0.03, '#2e2217', 0);
            for (i = 0; i < 11; i++) line([-0.35 + i * 0.07, 1.2, -0.35 + i * 0.07, 1.09 - (i % 2) * 0.03], '#f6dc86', 0.03);
            cord([-0.12, 1.6, 0, 1.7, 0.12, 1.6], '#8a6a1e', 0.03, true);
        },
        high: function () {
            posts('#8a6a1e');
            var p = [-1.7, 1.44, 1.7, 1.44], x, i = 0;
            for (x = 1.7; x >= -1.7; x -= 0.1) p.push(x, i++ % 2 ? 0.92 : 0.78);
            poly(p, '#d9a827');
            for (x = -1.6, i = 0; x < 1.65; x += 0.1, i++) line([x, 1.38, x, 0.94], i % 3 ? '#b98a1a' : '#f6dc86', 0.022);
            box(-1.76, 1.4, 3.52, 0.1, 0.04, '#f1d06b');
            spark4(-1.1, 1.14, 0.1, '#fff8dc', 0.02); spark4(0.2, 1.22, 0.12, '#fff8dc', 0.02); spark4(1.2, 1.1, 0.09, '#fff8dc', 0.02);
        }
    };
    /* 3 Speak Now: a box of violet flowers, a ball gown on a dress form, a garland of flowers */
    PAINT[2] = {
        low: function () {
            var i;
            for (i = 0; i < 6; i++) oval(-0.32 + i * 0.13, 0.26, 0.1, 0.05, '#4f8a5a', 0.025, 0.8 - i * 0.3);
            box(-0.4, 0, 0.8, 0.22, 0.04, '#e7daf3');
            line([-0.36, 0.11, 0.36, 0.11], '#b99ad6', 0.025);
            flower(-0.26, 0.4, 0.12, '#8e5bb8', '#f6d55c'); flower(0.27, 0.4, 0.12, '#7a48a6', '#f6d55c'); flower(0.0, 0.5, 0.13, '#a877d0', '#f6d55c');
        },
        block: function () {
            oval(0, 0.04, 0.22, 0.04, '#6b5a7a'); box(-0.03, 0.04, 0.06, 0.14, 0, '#6b5a7a', 0.02);
            sg.beginPath(); sg.moveTo(-0.11, 1.04); sg.bezierCurveTo(-0.2, 0.72, -0.47, 0.42, -0.47, 0.12);
            sg.lineTo(0.47, 0.12); sg.bezierCurveTo(0.47, 0.42, 0.2, 0.72, 0.11, 1.04); sg.closePath(); fin('#8e5bb8');
            line([-0.42, 0.44, 0, 0.36, 0.42, 0.44], '#c4a0e0', 0.045, true);
            line([-0.29, 0.72, 0, 0.65, 0.29, 0.72], '#c4a0e0', 0.045, true);
            var i;
            for (i = 0; i < 6; i++) oval(-0.39 + i * 0.156, 0.13, 0.078, 0.06, '#b68ad6', 0.03);
            poly([-0.11, 1.04, -0.17, 1.36, -0.07, 1.43, 0, 1.34, 0.07, 1.43, 0.17, 1.36, 0.11, 1.04], '#7a48a6');
            box(-0.14, 1.0, 0.28, 0.07, 0.02, '#f0d8ff', 0.025);
            box(-0.035, 1.38, 0.07, 0.15, 0.02, '#d8cbb8', 0.03); oval(0, 1.56, 0.07, 0.045, '#d8cbb8', 0.03);
            spark4(-0.2, 0.52, 0.06, '#f6ecff', 0.012); spark4(0.16, 0.3, 0.07, '#f6ecff', 0.012); spark4(0.08, 0.82, 0.05, '#f6ecff', 0.012);
        },
        high: function () {
            posts('#6f5a86');
            var xs = [-1.5, -1.0, -0.5, 0, 0.5, 1.0, 1.5], i, j, x, y;
            function gy(x) { return 1.2 + 0.24 * (x / 1.74) * (x / 1.74); }
            cord([-1.74, 1.44, -0.9, 1.25, 0, 1.2, 0.9, 1.25, 1.74, 1.44], '#4f8a5a', 0.2, true);
            for (i = 0; i < xs.length; i++) {                      /* hanging clusters */
                x = xs[i]; y = gy(x) - 0.1;
                for (j = 0; j < 4; j++) oval(x + (j % 2 ? 0.05 : -0.05), y - j * 0.1, 0.085 - j * 0.012, 0.075 - j * 0.01, j % 2 ? '#a877d0' : '#8e5bb8', 0.025);
            }
            for (i = 0; i < 6; i++) { x = -1.25 + i * 0.5; flower(x, gy(x) + 0.02, 0.1, i % 2 ? '#f0d8ff' : '#c4a0e0', '#f6d55c'); }
        }
    };
    /* 4 Red: a black hat, trunks with a scarf and heart sunglasses, a long scarf across the catwalk */
    PAINT[3] = {
        low: function () {
            oval(0, 0.1, 0.47, 0.1, '#1e1b1c');
            box(-0.25, 0.1, 0.5, 0.36, 0.12, '#262223');
            box(-0.25, 0.13, 0.5, 0.1, 0.02, '#c0262d', 0.025);
            line([-0.16, 0.38, 0.02, 0.41], '#5a5556', 0.025);
        },
        block: function () {
            box(-0.44, 0, 0.88, 0.8, 0.05, '#7b4a2b');
            box(-0.28, 0, 0.09, 0.8, 0, '#4a2c18', 0.02); box(0.19, 0, 0.09, 0.8, 0, '#4a2c18', 0.02);
            box(-0.06, 0.6, 0.12, 0.1, 0.02, '#e9c46a', 0.02);
            box(-0.38, 0.8, 0.76, 0.6, 0.05, '#d3b48a');
            line([-0.36, 1.1, 0.36, 1.1], '#a88a62', 0.03);
            box(-0.42, 1.34, 0.84, 0.14, 0.05, '#c0262d');
            box(0.2, 0.58, 0.2, 0.86, 0.04, '#c0262d');
            var i;
            for (i = 0; i < 4; i++) line([0.21, 0.72 + i * 0.16, 0.39, 0.72 + i * 0.16], '#f3e4d3', 0.035);
            for (i = 0; i < 4; i++) line([0.23 + i * 0.05, 0.58, 0.23 + i * 0.05, 0.5], '#c0262d', 0.025);
            heart(-0.22, 1.64, 0.1, '#e5484d', 0.03); heart(0.02, 1.64, 0.1, '#e5484d', 0.03);
            line([-0.13, 1.66, -0.07, 1.66], INK, 0.03);
        },
        high: function () {
            posts('#5a3a2a');
            function top(x) { return 1.48 - 0.24 * (1 - (x / 1.74) * (x / 1.74)); }
            sg.beginPath(); sg.moveTo(-1.74, 1.48); sg.quadraticCurveTo(0, 1.0, 1.74, 1.48); sg.lineTo(1.74, 1.02);
            sg.quadraticCurveTo(0, 0.54, -1.74, 1.02); sg.closePath(); fin('#c0262d');
            var i, x;
            for (i = 0; i < 9; i++) { x = -1.44 + i * 0.36; line([x, top(x) - 0.04, x, top(x) - 0.42], i % 2 ? '#f3e4d3' : '#8f1a20', 0.07); }
            for (i = 0; i < 4; i++) { line([-1.7 + i * 0.05, 1.02, -1.72 + i * 0.05, 0.86], '#c0262d', 0.025); line([1.55 + i * 0.05, 1.02, 1.57 + i * 0.05, 0.86], '#c0262d', 0.025); }
        }
    };
    /* 5 1989: a seagull, a big instant photo, a flock of seagulls */
    function gull(cx, cy, s) {
        poly([cx - 0.08 * s, cy + 0.02 * s, cx - 0.5 * s, cy + 0.44 * s, cx - s, cy + 0.16 * s, cx - 0.52 * s, cy + 0.06 * s, cx - 0.1 * s, cy - 0.2 * s], '#ffffff');
        poly([cx + 0.08 * s, cy + 0.02 * s, cx + 0.5 * s, cy + 0.44 * s, cx + s, cy + 0.16 * s, cx + 0.52 * s, cy + 0.06 * s, cx + 0.1 * s, cy - 0.2 * s], '#ffffff');
        poly([cx - s, cy + 0.16 * s, cx - 0.78 * s, cy + 0.29 * s, cx - 0.74 * s, cy + 0.11 * s], '#5a6b78', 0.02);
        poly([cx + s, cy + 0.16 * s, cx + 0.78 * s, cy + 0.29 * s, cx + 0.74 * s, cy + 0.11 * s], '#5a6b78', 0.02);
        oval(cx, cy - 0.08 * s, 0.17 * s, 0.26 * s, '#ffffff');
        oval(cx, cy + 0.16 * s, 0.13 * s, 0.12 * s, '#ffffff');
        poly([cx - 0.05 * s, cy + 0.12 * s, cx + 0.05 * s, cy + 0.12 * s, cx, cy], '#f0a030', 0.02);
        oval(cx - 0.06 * s, cy + 0.2 * s, 0.022 * s, 0.022 * s, '#12314a', 0); oval(cx + 0.06 * s, cy + 0.2 * s, 0.022 * s, 0.022 * s, '#12314a', 0);
    }
    PAINT[4] = {
        low: function () {
            line([-0.05, 0.02, -0.03, 0.16], '#f0a030', 0.035); line([0.09, 0.02, 0.07, 0.16], '#f0a030', 0.035);
            poly([-0.24, 0.32, -0.46, 0.4, -0.3, 0.2], '#5a6b78');
            oval(0, 0.28, 0.31, 0.17, '#ffffff', LW, 0.15);
            oval(-0.07, 0.3, 0.2, 0.1, '#9fb4c4', 0.03, 0.2);
            oval(0.24, 0.5, 0.13, 0.12, '#ffffff');
            poly([0.34, 0.54, 0.5, 0.47, 0.34, 0.44], '#f0a030', 0.025);
            oval(0.27, 0.53, 0.024, 0.024, '#12314a', 0);
        },
        block: function () {
            box(-0.45, 0, 0.9, 1.74, 0.04, '#ffffff');
            box(-0.37, 0.44, 0.74, 1.22, 0.02, '#8fcdf2', 0.03);
            box(-0.37, 0.44, 0.74, 0.4, 0.02, '#2f7fb8', 0.03);
            line([-0.3, 0.7, -0.18, 0.75, -0.06, 0.7, 0.06, 0.75, 0.18, 0.7, 0.3, 0.75], '#d4edfa', 0.03, true);
            oval(0.17, 1.38, 0.13, 0.13, '#ffe38a', 0.025);
            line([-0.26, 1.2, -0.17, 1.28, -0.08, 1.2, 0.01, 1.28, 0.1, 1.2], INK, 0.03, true);
            line([-0.24, 0.24, -0.1, 0.2, 0.02, 0.26, 0.2, 0.2], '#9fb4c4', 0.03, true);
        },
        high: function () {
            gull(-1.3, 1.0, 0.5); gull(-0.44, 1.16, 0.5); gull(0.44, 0.98, 0.5); gull(1.3, 1.14, 0.5);
        }
    };
    /* 6 reputation: a coiled snake, a speaker tower, a truss of green lamps */
    PAINT[5] = {
        low: function () {
            oval(0, 0.11, 0.43, 0.11, '#1f5a3a'); oval(0, 0.23, 0.33, 0.1, '#267048'); oval(0, 0.34, 0.22, 0.085, '#1f5a3a');
            cord([0.08, 0.36, 0.2, 0.48, 0.14, 0.58], '#267048', 0.09, true);
            oval(0.08, 0.61, 0.12, 0.075, '#2f8a58', LW, -0.3);
            oval(0.04, 0.63, 0.02, 0.02, '#f3e36b', 0);
            line([-0.03, 0.58, -0.12, 0.56, -0.17, 0.6], '#e5484d', 0.022); line([-0.12, 0.56, -0.17, 0.52], '#e5484d', 0.022);
            line([-0.3, 0.1, -0.1, 0.06, 0.1, 0.06, 0.3, 0.1], '#3fae6a', 0.02, true);
        },
        block: function () {
            box(-0.43, 0, 0.86, 1.72, 0.04, '#17171a');
            oval(0, 0.44, 0.28, 0.28, '#26262b'); oval(0, 0.44, 0.1, 0.1, '#3a3a40', 0.02);
            oval(0, 1.02, 0.2, 0.2, '#26262b'); oval(0, 1.02, 0.07, 0.07, '#3a3a40', 0.02);
            box(-0.34, 1.32, 0.68, 0.06, 0.02, '#3fae6a', 0.015);
            line([-0.14, 1.62, 0.0, 1.66, 0.1, 1.58, -0.04, 1.5, 0.08, 1.44, 0.2, 1.48], '#3fae6a', 0.05, true);
        },
        high: function () {
            posts('#8f969d');
            box(-1.76, 1.3, 3.52, 0.2, 0.02, '#26262b');
            var p = [], x, i = 0;
            for (x = -1.7; x <= 1.71; x += 0.2) p.push(x, i++ % 2 ? 1.46 : 1.34);
            line(p, '#c9ced4', 0.025);
            for (i = 0; i < 5; i++) lamp(-1.3 + i * 0.65, 1.3, '#1c1c1f', '#3fae6a');
        }
    };
