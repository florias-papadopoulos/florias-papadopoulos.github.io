
    /* ---------- sprites: the cars, the pursuers, the things on the road and the lights, each drawn once ---------- */
    /* every vehicle points up, its centre in the middle of the sprite */
    function shadowUnder(x, w, l, r) { x.fillStyle = 'rgba(0,0,0,.38)'; rr(x, -w / 2 + 2, -l / 2 + 4, w, l, r); x.fill(); }
    function lamps(x, w, l) {                              /* headlights in front, tail lights behind */
        x.fillStyle = '#fff6c9'; oval(x, -w / 2 + 6, -l / 2 + 3, 4, 2.4); x.fill(); oval(x, w / 2 - 6, -l / 2 + 3, 4, 2.4); x.fill();
        x.fillStyle = '#ff4747'; x.fillRect(-w / 2 + 3, l / 2 - 4, 7, 3); x.fillRect(w / 2 - 10, l / 2 - 4, 7, 3);
    }

    /* the getaway car: a small open-top car, the seat left empty for the pet (drawn live, 70-draw.js) */
    var SEAT = lum(C.fur) > 0.55 ? '#463853' : '#eadfc8';  /* a seat the fur stands out against */
    var sprCar = sprite(46, 72, function (x) {
        x.translate(23, 36);
        shadowUnder(x, 34, 60, 10);
        x.fillStyle = '#34c3ae'; rr(x, -17, -30, 34, 60, 10); x.fill();
        x.fillStyle = '#5fdcc8'; rr(x, -13, -29, 26, 20, 8); x.fill();                 /* bonnet, lit from above */
        x.fillStyle = '#f6efdc'; x.fillRect(-4.5, -29, 3, 18); x.fillRect(1.5, -29, 3, 18);   /* two cream stripes */
        x.strokeStyle = '#1c8576'; x.lineWidth = 1.6; rr(x, -17, -30, 34, 60, 10); x.stroke();
        x.fillStyle = '#1c8576'; oval(x, -18.5, -9, 2.4, 3.4); x.fill(); oval(x, 18.5, -9, 2.4, 3.4); x.fill();   /* mirrors */
        x.fillStyle = '#2a2433'; rr(x, -13, -8, 26, 29, 6); x.fill();                  /* the open cabin */
        x.fillStyle = SEAT; rr(x, -11, 3, 22, 15, 5); x.fill();                        /* one wide seat */
        x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 4); x.lineTo(0, 17); x.stroke();
        x.fillStyle = 'rgba(200,236,255,.8)';                                          /* windscreen */
        x.beginPath(); x.moveTo(-13, -7); x.quadraticCurveTo(0, -14, 13, -7); x.lineTo(12, -4); x.quadraticCurveTo(0, -10, -12, -4); x.closePath(); x.fill();
        x.strokeStyle = '#17131c'; x.lineWidth = 2; disc(x, 0, -1.5, 4.6); x.stroke();   /* steering wheel */
        x.fillStyle = '#2fae9b'; rr(x, -13, 22, 26, 7, 3); x.fill();                   /* boot lid */
        lamps(x, 34, 60);
    });

    /* traffic and parked cars: five closed cars, the fourth a taxi */
    var CARCOL = [['#c9ced8', '#8d93a1'], ['#4f7fd0', '#35599a'], ['#c25a55', '#8c3c39'], ['#eec23f', '#b58d1f'], ['#5c9a72', '#3d6b4d']];
    var sprCars = CARCOL.map(function (c, i) {
        return sprite(40, 64, function (x) {
            x.translate(20, 32);
            shadowUnder(x, 30, 54, 8);
            x.fillStyle = c[0]; rr(x, -15, -27, 30, 54, 8); x.fill();
            x.strokeStyle = c[1]; x.lineWidth = 1.4; rr(x, -15, -27, 30, 54, 8); x.stroke();
            x.fillStyle = '#1b2233'; rr(x, -12, -14, 24, 31, 5); x.fill();             /* glass all round */
            x.fillStyle = c[1]; rr(x, -11, -8, 22, 19, 4); x.fill();                   /* roof */
            x.fillStyle = 'rgba(160,205,240,.55)'; x.fillRect(-9, -13, 18, 3);
            if (i === 3) { x.fillStyle = '#fff2a8'; rr(x, -5, -2, 10, 5, 1.5); x.fill(); }   /* the taxi's roof light */
            lamps(x, 30, 54);
        });
    });

    /* a paparazzo on a scooter: helmet, jacket, one arm holding the camera out in front */
    var SCOOT = [['#f1e9d6', '#e25555'], ['#f3a24b', '#3f6fb5'], ['#b9e0d2', '#8a4fb0']];
    var sprScoot = SCOOT.map(function (c) {
        return sprite(30, 46, function (x) {
            x.translate(15, 23);
            x.fillStyle = 'rgba(0,0,0,.38)'; oval(x, 2, 3, 8, 18); x.fill();
            x.fillStyle = '#15151b'; rr(x, -2.2, -20, 4.4, 9, 2); x.fill(); rr(x, -2.6, 10, 5.2, 10, 2); x.fill();   /* wheels */
            x.fillStyle = c[0]; rr(x, -6, -13, 12, 27, 5); x.fill();                   /* the scooter */
            x.strokeStyle = '#15151b'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(-8.5, -11.5); x.lineTo(8.5, -11.5); x.stroke();
            x.fillStyle = '#fff6c9'; disc(x, 0, -14.5, 2.6); x.fill();
            x.fillStyle = '#ff4747'; x.fillRect(-3, 13, 6, 2);
            x.strokeStyle = '#39405c'; x.lineWidth = 3.4; x.lineCap = 'round';        /* arms */
            x.beginPath(); x.moveTo(-6, 2); x.lineTo(-8, -10); x.moveTo(6, 2); x.lineTo(10, -9); x.stroke();
            x.fillStyle = '#39405c'; oval(x, 0, 3, 8.5, 5.5); x.fill();                /* shoulders */
            x.fillStyle = '#f4f1ea'; disc(x, 0, 1, 5.6); x.fill();                     /* helmet */
            x.fillStyle = c[1]; x.fillRect(-1.3, -4.6, 2.6, 11);
            x.fillStyle = '#101014'; rr(x, 6.5, -15, 7, 6.5, 1.5); x.fill();           /* the camera */
            x.fillStyle = '#7fd4ff'; disc(x, 10, -15.5, 2); x.fill();
            x.fillStyle = '#e9e9ee'; x.fillRect(7, -10, 3, 2);
        });
    });
    /* the press van: a photographer with a long lens out of the roof hatch, a dish behind */
    var sprVan = sprite(48, 86, function (x) {
        x.translate(24, 43);
        shadowUnder(x, 36, 74, 7);
        x.fillStyle = '#ece8df'; rr(x, -18, -37, 36, 74, 7); x.fill();
        x.strokeStyle = '#a9a498'; x.lineWidth = 1.4; rr(x, -18, -37, 36, 74, 7); x.stroke();
        x.fillStyle = '#1b2233'; rr(x, -15, -33, 30, 9, 3); x.fill();
        x.fillStyle = 'rgba(160,205,240,.5)'; x.fillRect(-12, -31, 24, 3);
        x.fillStyle = '#d8443f'; x.fillRect(-18, -20, 36, 4);                           /* a red band */
        x.fillStyle = '#d8443f'; x.font = 'bold 9px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('SNAP', 0, 13);
        x.fillStyle = '#c9c4b8'; disc(x, 0, 26.5, 7); x.fill(); x.strokeStyle = '#8f8a7e'; x.lineWidth = 1.2; x.stroke();   /* dish */
        x.fillStyle = '#6d695f'; disc(x, 0, 26.5, 2); x.fill();
        x.fillStyle = '#20222c'; rr(x, -9, -12, 18, 18, 3); x.fill();                  /* roof hatch */
        x.fillStyle = '#4a5270'; oval(x, 0, 0, 7.5, 5); x.fill();                      /* the photographer */
        x.fillStyle = '#d8443f'; disc(x, 0, -1, 4.6); x.fill();
        x.fillStyle = '#101014'; rr(x, -3, -17, 6, 13, 1.5); x.fill();                 /* long lens */
        x.fillStyle = '#7fd4ff'; rr(x, -3, -18.5, 6, 2.5, 1); x.fill();
        x.fillStyle = '#e9e9ee'; x.fillRect(3.5, -11, 3.5, 2.5);
        lamps(x, 36, 74);
    });

    var sprCone = sprite(20, 20, function (x) {
        x.translate(10, 10);
        x.fillStyle = 'rgba(0,0,0,.35)'; rr(x, -6, -5, 14, 14, 3); x.fill();
        x.fillStyle = '#c9521a'; rr(x, -7.5, -7.5, 15, 15, 3); x.fill();
        x.fillStyle = '#ff8a3d'; disc(x, 0, 0, 5.6); x.fill();
        x.fillStyle = '#fff'; disc(x, 0, 0, 3.6); x.fill();
        x.fillStyle = '#ff7a2a'; disc(x, 0, 0, 1.9); x.fill();
    });
    var sprBoard = sprite(56, 20, function (x) {
        x.translate(28, 10);
        x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(-23, -1, 50, 9);
        x.fillStyle = '#3a3d48'; x.fillRect(-21, -7, 4, 14); x.fillRect(17, -7, 4, 14);
        x.fillStyle = '#f4f1ea'; rr(x, -25, -4.5, 50, 9, 2); x.fill();
        x.save(); rr(x, -25, -4.5, 50, 9, 2); x.clip();
        x.fillStyle = '#e0453f';
        for (var i = -30; i < 30; i += 12) { x.beginPath(); x.moveTo(i, 5); x.lineTo(i + 6, 5); x.lineTo(i + 12, -5); x.lineTo(i + 6, -5); x.closePath(); x.fill(); }
        x.restore();
        x.fillStyle = '#ffc04a'; disc(x, -21, -6, 2.6); x.fill(); disc(x, 21, -6, 2.6); x.fill();
    });
    var sprRocks = [0, 1].map(function (v) {
        return sprite(34, 32, function (x) {
            x.translate(17, 16);
            x.fillStyle = 'rgba(0,0,0,.35)'; oval(x, 2, 3, 13, 11); x.fill();
            x.fillStyle = '#6b6258';
            x.beginPath();
            if (v) { x.moveTo(-12, 2); x.lineTo(-7, -10); x.lineTo(4, -12); x.lineTo(13, -3); x.lineTo(10, 9); x.lineTo(-4, 11); }
            else { x.moveTo(-13, -2); x.lineTo(-4, -11); x.lineTo(9, -9); x.lineTo(13, 3); x.lineTo(3, 11); x.lineTo(-9, 8); }
            x.closePath(); x.fill();
            x.fillStyle = '#8d8377';
            x.beginPath(); x.moveTo(-6, -7); x.lineTo(4, -9); x.lineTo(7, -1); x.lineTo(-3, 1); x.closePath(); x.fill();
        });
    });

    /* pickups glow so that they read on the dark road */
    function halo(x, r, rgb, a) {
        var gr = x.createRadialGradient(0, 0, 0, 0, 0, r);
        gr.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
        x.fillStyle = gr; disc(x, 0, 0, r); x.fill();
    }
    var sprStar = sprite(40, 40, function (x) {
        x.translate(20, 20);
        halo(x, 20, '255,214,90', 0.5);
        x.beginPath();
        for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 5.2 : 12; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
        x.closePath();
        x.fillStyle = '#ffd84a'; x.fill(); x.strokeStyle = '#fff6c9'; x.lineWidth = 1.4; x.lineJoin = 'round'; x.stroke();
    });
    var sprShades = sprite(48, 40, function (x) {
        x.translate(24, 20);
        halo(x, 20, '255,122,200', 0.5);
        x.fillStyle = '#17131c'; x.strokeStyle = '#ff9ad6'; x.lineWidth = 2;
        rr(x, -15, -6, 13, 11, 4.5); x.fill(); x.stroke(); rr(x, 2, -6, 13, 11, 4.5); x.fill(); x.stroke();
        x.beginPath(); x.moveTo(-2, -2); x.quadraticCurveTo(0, -4.5, 2, -2); x.stroke();
        x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.4;
        x.beginPath(); x.moveTo(-12, 1); x.lineTo(-8, -3); x.moveTo(5, 1); x.lineTo(9, -3); x.stroke();
    });
    var sprBolt = sprite(40, 40, function (x) {
        x.translate(20, 20);
        halo(x, 20, '110,225,255', 0.5);
        x.fillStyle = '#12303d'; disc(x, 0, 0, 12); x.fill();
        x.strokeStyle = '#6fe1ff'; x.lineWidth = 2; x.stroke();
        x.fillStyle = '#ffe45c';
        x.beginPath(); x.moveTo(2, -9); x.lineTo(-6, 1.5); x.lineTo(-0.5, 1.5); x.lineTo(-2, 9); x.lineTo(6, -1.5); x.lineTo(0.5, -1.5); x.closePath(); x.fill();
    });

    /* lights, added on top of the dark world: a round pool, a cone, a camera flash */
    function pool(r, rgb, a) { return sprite(r * 2, r * 2, function (x) { x.translate(r, r); halo(x, r, rgb, a); }); }
    function cone(len, half, rgb, a) {                     /* the tip at the bottom middle, shining up */
        return sprite(len * 1.3, len, function (x, w) {
            x.translate(w / 2, len);
            for (var i = 0; i < 9; i++) {                  /* nine wedges, each narrower and a little shorter: soft sides, no rings */
                var h = half * (1 - i * 0.1), q = len * (1 - ((i * 4) % 9) * 0.02), gr = x.createRadialGradient(0, 0, 4, 0, 0, q);
                gr.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
                x.fillStyle = gr;
                x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, q, -Math.PI / 2 - h, -Math.PI / 2 + h); x.closePath(); x.fill();
            }
        });
    }
    var sprBeam = cone(210, 0.46, '255,240,190', 0.085), sprBeamS = cone(120, 0.42, '255,240,200', 0.06);
    var sprTail = pool(16, '255,60,60', 0.55), sprGlowW = pool(46, '255,255,255', 0.55);
    var sprFlash = sprite(120, 120, function (x) {
        x.translate(60, 60);
        halo(x, 60, '255,255,255', 0.9);
        x.fillStyle = 'rgba(255,255,255,.9)';
        for (var i = 0; i < 8; i++) {
            var a = i * Math.PI / 4, q = i % 2 ? 30 : 56;
            x.beginPath(); x.moveTo(Math.cos(a + 1.57) * 3, Math.sin(a + 1.57) * 3); x.lineTo(Math.cos(a) * q, Math.sin(a) * q);
            x.lineTo(Math.cos(a - 1.57) * 3, Math.sin(a - 1.57) * 3); x.closePath(); x.fill();
        }
    });
    /* slide sparkles by boost size: white, gold, pink */
    var sprSpark = ['#eaf6ff', '#ffd84a', '#ff8fd0'].map(function (c) {
        return sprite(14, 14, function (x) {
            x.translate(7, 7); x.fillStyle = c;
            x.beginPath(); x.moveTo(0, -7); x.quadraticCurveTo(1, -1, 7, 0); x.quadraticCurveTo(1, 1, 0, 7); x.quadraticCurveTo(-1, 1, -7, 0); x.quadraticCurveTo(-1, -1, 0, -7); x.fill();
        });
    });
    var sprPuff = pool(14, '215,220,235', 0.5);
