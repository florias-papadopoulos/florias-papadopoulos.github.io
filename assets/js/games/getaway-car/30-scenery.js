
    /* ---------- scenery: buildings, neon signs, lamps, the bridge's towers, pines, the border gate ---------- */
    /* a repeating texture in world units, laid over a plain colour */
    function tile(w, h, fn) {
        var p = g.createPattern(sprite(w, h, fn), 'repeat');
        try { p.setTransform(new DOMMatrix([1 / SS, 0, 0, 1 / SS, 0, 0])); } catch (e) { /* an old browser: a coarser texture */ }
        return p;
    }
    var texRnd = rng(13);
    var texCity = tile(128, 128, function (x) {            /* dark paving between the houses */
        x.strokeStyle = 'rgba(255,255,255,.035)'; x.lineWidth = 1;
        for (var i = 0; i < 128; i += 32) { x.beginPath(); x.moveTo(i + 0.5, 0); x.lineTo(i + 0.5, 128); x.moveTo(0, i + 0.5); x.lineTo(128, i + 0.5); x.stroke(); }
        for (i = 0; i < 40; i++) { x.fillStyle = 'rgba(0,0,0,' + (0.1 + texRnd() * 0.15) + ')'; x.fillRect(texRnd() * 124, texRnd() * 124, 2 + texRnd() * 4, 2 + texRnd() * 4); }
    });
    var texWet = tile(128, 256, function (x) {             /* wet asphalt: faint streaks of light */
        for (var i = 0; i < 46; i++) {
            x.fillStyle = 'rgba(170,195,255,' + (0.03 + texRnd() * 0.06) + ')';
            x.fillRect(texRnd() * 126, texRnd() * 190, 1 + texRnd() * 1.5, 18 + texRnd() * 44);
        }
        for (i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(texRnd() * 127, texRnd() * 255, 1, 1); }
    });
    var texSea = tile(256, 256, function (x) {             /* little waves and glints */
        x.lineCap = 'round';
        for (var i = 0; i < 60; i++) {
            var a = 12 + texRnd() * 228, b = 8 + texRnd() * 240, w = 7 + texRnd() * 12;
            x.strokeStyle = 'rgba(150,190,240,' + (0.06 + texRnd() * 0.09) + ')'; x.lineWidth = 1.4;
            x.beginPath(); x.moveTo(a - w, b); x.quadraticCurveTo(a, b - 4, a + w, b); x.stroke();
        }
        for (i = 0; i < 12; i++) { x.fillStyle = 'rgba(225,238,255,.2)'; x.fillRect(10 + texRnd() * 230, 6 + texRnd() * 244, 5 + texRnd() * 8, 1.4); }
    });
    var texLand = tile(128, 128, function (x) {            /* rough ground */
        for (var i = 0; i < 90; i++) {
            x.fillStyle = i % 3 ? 'rgba(0,0,0,' + (0.06 + texRnd() * 0.1) + ')' : 'rgba(150,180,130,.07)';
            disc(x, 3 + texRnd() * 122, 3 + texRnd() * 122, 1 + texRnd() * 2.6); x.fill();
        }
    });

    /* a house: its roof from above and, below it, the lit front that faces the viewer */
    var FRONT = 30;
    function house(w, d, rnd) {
        var roofs = ['#232745', '#2b2542', '#1e2b40', '#30283c', '#262c3a', '#2a2f4a'], col = roofs[(rnd() * roofs.length) | 0];
        return sprite(w, d + FRONT, function (x) {
            var i, n, a, b, q, cols;
            x.fillStyle = col; x.fillRect(0, 0, w, d);
            x.strokeStyle = 'rgba(255,255,255,.11)'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, d - 3);
            x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1; x.strokeRect(4.5, 4.5, w - 9, d - 9);
            n = 2 + ((rnd() * 3) | 0);
            for (i = 0; i < n; i++) {
                a = 10 + rnd() * (w - 46); b = 10 + rnd() * (d - 40); q = rnd();
                if (q < 0.4) {                             /* an air conditioner */
                    x.fillStyle = '#3d425c'; x.fillRect(a, b, 20, 13);
                    x.fillStyle = '#23263a'; disc(x, a + 6.5, b + 6.5, 4); x.fill(); disc(x, a + 14.5, b + 6.5, 3); x.fill();
                } else if (q < 0.72) {                     /* a lit skylight */
                    x.fillStyle = 'rgba(255,215,140,.16)'; x.fillRect(a - 4, b - 4, 30, 22);
                    x.fillStyle = rnd() < 0.7 ? '#ffd98a' : '#a8e4ff'; x.fillRect(a, b, 22, 14);
                    x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 1; x.strokeRect(a + 0.5, b + 0.5, 21, 13);
                    x.beginPath(); x.moveTo(a + 11, b); x.lineTo(a + 11, b + 14); x.stroke();
                } else if (q < 0.88) {                     /* a water tank */
                    x.fillStyle = '#4c423d'; disc(x, a + 10, b + 10, 9.5); x.fill();
                    x.strokeStyle = '#2c2522'; x.lineWidth = 1.5; x.stroke();
                } else {                                   /* the stair hut */
                    x.fillStyle = '#3a3f58'; x.fillRect(a, b, 18, 15);
                    x.fillStyle = '#ffd98a'; x.fillRect(a + 6, b + 9, 6, 6);
                }
            }
            /* the front: a row of windows, most of them lit */
            x.fillStyle = mix(col, '#000000', 0.42); x.fillRect(0, d, w, FRONT);
            cols = Math.floor((w - 10) / 16);
            for (i = 0; i < cols; i++) {
                q = rnd();
                x.fillStyle = q < 0.48 ? '#ffd98a' : q < 0.6 ? '#9fe3ff' : q < 0.68 ? '#ffb3d9' : '#10121c';
                x.fillRect(8 + i * ((w - 16) / cols), d + 6, 9, 13);
            }
            x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(0, d + FRONT - 5, w, 5);
        });
    }
    var bldRnd = rng(41), HOUSES = [];
    [[120, 110], [140, 150], [160, 120], [175, 180], [130, 200], [150, 100], [170, 140], [125, 160], [160, 190], [145, 125]].forEach(function (s) {
        HOUSES.push(house(s[0], s[1], bldRnd));
    });

    /* neon: five colours, seven signs (plain words and a star) on a dark board */
    var NEON = [['255,79,163', '#ff4fa3'], ['63,224,255', '#3fe0ff'], ['255,228,92', '#ffe45c'], ['99,245,154', '#63f59a'], ['176,124,255', '#b07cff']];
    var SIGNS = [['HOTEL', 0], ['DINER', 1], ['CINEMA', 2], ['OPEN', 3], ['CAFE', 4], ['24H', 1], ['*', 2]];
    var sprNeon = SIGNS.map(function (s) {
        return sprite(70, 30, function (x) {
            var c = NEON[s[1]][1];
            x.fillStyle = '#11121d'; rr(x, 3, 4, 64, 22, 4); x.fill();
            x.shadowColor = c; x.shadowBlur = 7 * SS; x.strokeStyle = c; x.fillStyle = '#fff'; x.lineWidth = 1.6; x.lineJoin = 'round';
            rr(x, 5.5, 6.5, 59, 17, 3); x.stroke();
            if (s[0] === '*') {
                x.beginPath();
                for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 2.8 : 6.5; x.lineTo(35 + Math.cos(a) * q, 15 + Math.sin(a) * q); }
                x.closePath(); x.stroke();
            } else {
                x.font = 'bold 12px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
                x.strokeText(s[0], 35, 15.5); x.shadowBlur = 0; x.globalAlpha = 0.85; x.fillText(s[0], 35, 15.5);
            }
        });
    });
    var sprNeonGlow = NEON.map(function (c) { return pool(60, c[0], 0.34); });
    var sprPoolWarm = pool(125, '255,200,120', 0.3), sprPoolCool = pool(135, '205,228,255', 0.24), sprLampHead = pool(11, '255,240,200', 1);

    var sprTrees = [21, 27].map(function (r) {             /* a pine from above */
        return sprite(r * 2 + 8, r * 2 + 8, function (x) {
            x.translate(r + 4, r + 4);
            x.fillStyle = 'rgba(0,0,0,.3)'; disc(x, 3, 4, r); x.fill();
            var cols = ['#12291f', '#183a2a', '#215038', '#2d6646'], i, j, q;
            for (i = 0; i < 4; i++) {
                q = r * (1 - i * 0.24); x.fillStyle = cols[i]; x.beginPath();
                for (j = 0; j < 18; j++) { var a = j * TAU / 18 + i * 0.3, d = j % 2 ? q : q * 0.72; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
                x.closePath(); x.fill();
            }
        });
    });
    var sprBoat = sprite(34, 70, function (x) {
        x.translate(17, 35);
        halo(x, 17, '255,220,150', 0.25);
        x.fillStyle = '#d9dde6'; x.beginPath(); x.moveTo(0, -30); x.quadraticCurveTo(13, -10, 10, 28); x.lineTo(-10, 28); x.quadraticCurveTo(-13, -10, 0, -30); x.fill();
        x.fillStyle = '#7a8194'; rr(x, -6, -6, 12, 20, 3); x.fill();
        x.fillStyle = '#ffd98a'; x.fillRect(-4, -3, 8, 5);
    });
    var sprPylon = sprite(48, 66, function (x) {           /* a tower of the bridge */
        x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(6, 8, 40, 58);
        x.fillStyle = '#a8453a'; x.fillRect(2, 2, 40, 58);
        x.fillStyle = '#c95a4c'; x.fillRect(2, 2, 40, 6); x.fillRect(2, 2, 6, 58);
        x.fillStyle = '#6f2c25'; x.fillRect(12, 14, 20, 34);
        x.strokeStyle = '#a8453a'; x.lineWidth = 3; x.beginPath(); x.moveTo(12, 14); x.lineTo(32, 48); x.moveTo(32, 14); x.lineTo(12, 48); x.stroke();
    });
    var sprBooth = sprite(72, 96, function (x) {           /* a border post: roof and a lit window to the road */
        x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(6, 8, 64, 86);
        x.fillStyle = '#d9d3c4'; x.fillRect(2, 2, 64, 86);
        x.fillStyle = '#c6453e'; x.fillRect(2, 2, 64, 9); x.fillRect(2, 79, 64, 9);
        x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1;
        for (var i = 18; i < 80; i += 10) { x.beginPath(); x.moveTo(2, i); x.lineTo(66, i); x.stroke(); }
        x.fillStyle = '#ffe2a0'; x.fillRect(22, 34, 24, 22);
        x.strokeStyle = '#7d766a'; x.strokeRect(22.5, 34.5, 23, 21);
    });
    var sprTower = sprite(64, 64, function (x) {           /* the lighthouse on its rock */
        x.translate(32, 32);
        x.fillStyle = '#3c3a40'; x.beginPath(); x.moveTo(-28, 4); x.lineTo(-14, -24); x.lineTo(12, -28); x.lineTo(29, -6); x.lineTo(20, 24); x.lineTo(-12, 27); x.closePath(); x.fill();
        x.fillStyle = '#e9e5db'; disc(x, 0, 0, 14); x.fill();
        x.fillStyle = '#c6453e'; disc(x, 0, 0, 10); x.fill();
        x.fillStyle = '#e9e5db'; disc(x, 0, 0, 6.5); x.fill();
        x.fillStyle = '#fff3b8'; disc(x, 0, 0, 3.5); x.fill();
    });
    var sprSweep = cone(340, 0.16, '255,244,190', 0.1);

    /* the coast at night and at sunrise: the colours in between are made once, in 17 steps */
    var DAWN = [];
    (function () {
        var a = { land: '#16231f', sand: '#4a4336', sea: '#0d2038', road: '#2e2f3c', verge: '#27352b', cliff: '#3b332d' };
        var b = { land: '#44573a', sand: '#c9a878', sea: '#4b7b9c', road: '#55525b', verge: '#62754a', cliff: '#8a735c' };
        for (var i = 0; i <= 16; i++) { var o = {}; for (var k in a) o[k] = mix(a[k], b[k], i / 16); DAWN.push(o); }
    })();
    function dawnAt(y) { var t = clamp((y - S2 - 600) / (GATE - S2 - 600), 0, 1); return t * t * (3 - 2 * t); }
    function shoreOff(y) { return SH[2] + 46 + 30 * Math.sin(y * 0.011) + 14 * Math.sin(y * 0.037 + 1); }   /* sand between the road and the sea */
    function shore(y) { road(y); return RX + RW / RC + shoreOff(y); }

    var deco = [], dLo = 0, lit = [], lLo = 0, over = [], piers = [], lighthouse = null;
    function buildScenery() {
        var rnd = rng(L.seed + 5), side, col, y, b, e, yy, x0, i, n, top;
        function edge(y, sd, extra) { road(y); return RX + sd * (RW / RC + extra); }
        function stand(s, x, yc) { deco.push({ s: s, x: x - s.uw / 2, y: yc + s.uh / 2 }); }
        /* the city: four columns of houses on each side, the first one along the pavement */
        for (side = -1; side <= 1; side += 2) for (col = 0; col < 4; col++) {
            y = -300 + rnd() * 80;
            while (y < S1 - 230) {
                b = HOUSES[(rnd() * HOUSES.length) | 0];
                top = y + b.uh; e = -1e9;
                for (yy = y - 16; yy <= top + 16; yy += 24) e = Math.max(e, side * edge(yy, side, SH[0]));
                x0 = side * e + side * (5 + col * 186 + rnd() * 10);       /* the side nearest to the road */
                deco.push({ s: b, x: side > 0 ? x0 : x0 - b.uw, y: top });
                if (!col && rnd() < 0.5 && y > 60) {       /* a neon sign on the roof, its glow on the wet road */
                    n = (rnd() * SIGNS.length) | 0; yy = top - 16 - rnd() * (b.uh - FRONT - 34);
                    lit.push({ t: 1, y: yy, x: x0 + side * 40, n: n, c: SIGNS[n][1], rx: edge(yy, side, -30) });
                }
                y = top + 6 + rnd() * 26 + (rnd() < 0.15 ? 60 : 0);
            }
        }
        /* street lamps, one side then the other */
        for (y = 120, side = 1; y < S1 - 120; y += 236, side = -side) lit.push({ t: 0, y: y, x: edge(y, side, 9), px: edge(y, side, -36), side: side, cool: false });
        /* the bridge: lamps on both sides, towers with a beam across, piers below, a few boats */
        for (y = S1 + 90; y < S2 - 60; y += 330) for (side = -1; side <= 1; side += 2) lit.push({ t: 0, y: y, x: edge(y, side, 8), px: edge(y, side, -42), side: side, cool: true });
        for (y = S1 + 620; y < S2 - 400; y += 2080) {
            stand(sprPylon, edge(y, -1, 42), y); stand(sprPylon, edge(y, 1, 42), y);
            over.push({ t: 'beam', y: y, a: edge(y, -1, 30), b: edge(y, 1, 30) });
        }
        for (y = S1 + 150; y < S2 - 60; y += 520) { road(y); piers.push({ y: y, x: RX, w: RW / RC + 46 }); }
        for (y = S1 + 300; y < S2 - 200; y += 500 + rnd() * 700) { side = rnd() < 0.5 ? -1 : 1; stand(sprBoat, edge(y, side, 130 + rnd() * 520), y); }
        /* the coast: pines above the cliff on the left, the sea on the right with a lighthouse and boats */
        for (y = S2 + 50; y < ENDY; y += 30 + rnd() * 34) {
            n = 1 + ((rnd() * 2.4) | 0);
            for (i = 0; i < n; i++) stand(sprTrees[(rnd() * 2) | 0], edge(y, -1, SH[2] + 42 + Math.pow(rnd(), 1.4) * 760), y);
        }
        for (y = S2 + 900; y < GATE - 300; y += 1300 + rnd() * 900) stand(sprBoat, shore(y) + 110 + rnd() * 380, y);
        y = S2 + (GATE - S2) * 0.42; lighthouse = { x: shore(y) + 190, y: y };
        stand(sprTower, lighthouse.x, y);
        for (y = S2 + 200, side = 1; y < GATE - 760; y += 540) lit.push({ t: 0, y: y, x: edge(y, 1, 10), px: edge(y, 1, -34), side: 1, cool: false });
        for (y = GATE - 720; y < GATE + 400; y += 240) for (side = -1; side <= 1; side += 2) lit.push({ t: 0, y: y, x: edge(y, side, 10), px: edge(y, side, -34), side: side, cool: true });
        /* the border: a post on each side, a roof across the road, the barrier (drawn live) */
        stand(sprBooth, edge(GATE, -1, 52), GATE); stand(sprBooth, edge(GATE, 1, 52), GATE);
        over.push({ t: 'gate', y: GATE, a: edge(GATE, -1, 18), b: edge(GATE, 1, 18) });
        deco.sort(function (p, q) { return p.y - q.y; });
        lit.sort(function (p, q) { return p.y - q.y; });
    }
