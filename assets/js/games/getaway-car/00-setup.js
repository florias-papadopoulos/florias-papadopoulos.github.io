/* Getaway Car: a night drive out of the city to the border, seen from above. The visitor's pet (the cat, or the dog in
   dog mode) drives an open-top car along one winding road through three sectors: the night city, the long bridge and
   the coast road at sunrise. Paparazzi on scooters and in a van follow. When one is close its camera flashes and the
   film strip (the exposure meter) fills: a full strip means caught. The car accelerates by itself, the player steers
   and can brake. A hard turn at speed makes the car slide, a held slide charges a boost that fires when the car
   straightens. Stars, sunglasses (hidden for a few seconds) and turbo bolts lie on the road.
   Score: distance, pickups, slide time and near misses, plus a finish bonus that shrinks with the time taken and with
   the exposure taken. The folder's README.md lists the parts. Uses the shell API of assets/js/games/arcade.js. */
Arcade.register('getaway-car', function (api) {
    'use strict';
    api.css(
        '.gc { position: absolute; inset: 0; overflow: hidden; background: #0c0e1a; touch-action: none; user-select: none;' +
        '  -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }' +
        '.gc canvas { position: absolute; left: 0; top: 0; display: block; }' +
        '.gc-hint { position: absolute; left: 50%; top: 34%; transform: translate(-50%, -50%); padding: 10px 18px; border-radius: 16px;' +
        '  background: #fff; box-shadow: 0 8px 24px rgba(15, 23, 42, .3); color: #1e3a8a; font-weight: 700; text-align: center;' +
        '  line-height: 1.45; white-space: pre-line; width: max-content; max-width: calc(100% - 32px); pointer-events: none; }' +
        '.gc-hint small { display: block; margin-top: 4px; color: #5b6b80; font-weight: 600; font-size: .82rem; }' +
        '.gc-hint[hidden] { display: none; }');

    /* Difficulty, all numbers in one place. Lengths are world units (the car is 34 wide and 60 long).
       top: top speed per second; hw: half the road width in the city (the bridge is wider, the coast road narrower);
       secs: seconds per sector at about top speed (city, bridge, coast); off: share of the speed kept beside the road;
       assist: how fast the nose swings back along the road with no steering;
       crew: who chases and where it joins (0 the start, 1 the bridge, 2 the coast, 0.5 half way through the city);
       chase: a pursuer's speed near the car (x top) after its sprint [x top, seconds]; snap: longest burst of photos
       in one attack (seconds), then it falls back for rest seconds; pack: how many attack at once;
       fill, drain: the meter per second (one camera very close, nobody close);
       rowGap, two: bridge traffic (distance between rows, chance of two cars in a row);
       hzGap: distance between the things standing on the road (never less than 560); shades: sunglasses per sector;
       par: seconds to the border for the full time bonus; seed: the road */
    var LV = {
        easy:   { top: 290, hw: 104, secs: [36, 38, 38], off: 0.7,  assist: 3.2, crew: [['scooter', 0], ['van', 1]],
                  chase: 0.94, sprint: [1.1, 2],    snap: 1.6, rest: 7,   pack: 1, fill: 0.075, drain: 0.075,
                  rowGap: 470, two: 0,    hzGap: 900, shades: 2, par: 98,  seed: 1989 },
        normal: { top: 370, hw: 86,  secs: [40, 42, 42], off: 0.55, assist: 2.4, crew: [['scooter', 0], ['scooter', 0.5], ['van', 1]],
                  chase: 0.99, sprint: [1.1, 2.4],  snap: 2.4, rest: 5,   pack: 2, fill: 0.085, drain: 0.05,
                  rowGap: 350, two: 0.3,  hzGap: 620, shades: 1, par: 108, seed: 2017 },
        hard:   { top: 430, hw: 76,  secs: [42, 44, 44], off: 0.5,  assist: 1.9, crew: [['scooter', 0], ['scooter', 0.4], ['van', 1], ['scooter', 2]],
                  chase: 1.02, sprint: [1.1, 2.6],  snap: 2.6, rest: 4,   pack: 2, fill: 0.11,  drain: 0.035,
                  rowGap: 280, two: 0.5,  hzGap: 480, shades: 1, par: 114, seed: 2024 }
    };
    var L = LV[api.level()] || LV.normal;
    var DOG = document.documentElement.dataset.pet === 'dog', PET = DOG ? 'dog' : 'cat';
    var CALM = !!api.reducedMotion, TAU = Math.PI * 2;

    /* driving: turn rate of the nose (rad/s), how fast the path follows the nose (gripping, sliding), the angle between
       nose and path from which a slide starts and the one that keeps it going, how far the nose may point away from
       the road, boost speed (x top),
       slide seconds for a small, medium and big boost, sector speed (the bridge is a little faster) */
    var TURN = 2.3, GRIP = 7, GRIP_SLIDE = 4.2, SLIP_ON = 0.22, SLIP_KEEP = 0.12, REL = 0.85, BOOST = 1.32;
    var CHARGE = [0.3, 0.7, 1.2], CHARGE_MAX = 1.5, SPD = [1, 1.08, 1];
    /* score: the whole distance, a star, sunglasses or a bolt, a second of sliding (counted up to slideMax seconds), a
       near miss (up to nearMax of them), the finish bonus before time and exposure shrink it */
    var PTS = { dist: 3000, star: 20, item: 100, slide: 30, slideMax: 60, near: 60, nearMax: 30, finish: 6000 };

    /* the pet's colours come from the look picked on the site (cat.css), ginger when missing */
    var C = (function () {
        var cs = null;
        try { cs = getComputedStyle(document.documentElement); } catch (e) { /* ginger */ }
        function v(n, d) { var s = cs && cs.getPropertyValue('--' + n).trim(); return /^#[0-9a-f]{3,8}$/i.test(s || '') ? s : d; }
        return { fur: v('fur-bot', '#f0932c'), light: v('fur-top', '#ffc06e'), head: v('head-top', '#ffc479'), dark: v('fur-dark', '#de8a2c'),
                 stripe: v('stripe', '#cf7419'), cream: v('cream', '#ffe9c9'), tail: v('tail', '#f5a03c'),
                 ear: v('ear', DOG ? '#8a5428' : '#de8a2c'), nose: v('nose', DOG ? '#2b2220' : '#e58aa0'), line: '#2a1d16' };
    })();

    function rng(seed) {                                   /* mulberry32: the same road and the same things every run */
        return function () {
            seed = (seed + 0x6D2B79F5) | 0;
            var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function toward(v, target, step) { return v < target ? Math.min(target, v + step) : Math.max(target, v - step); }
    function rgbOf(hex) {
        var h = hex.replace('#', '');
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
    }
    function mix(a, b, t) {                                /* a colour between two hex colours */
        var p = rgbOf(a), q = rgbOf(b);
        return 'rgb(' + Math.round(p[0] + (q[0] - p[0]) * t) + ',' + Math.round(p[1] + (q[1] - p[1]) * t) + ',' + Math.round(p[2] + (q[2] - p[2]) * t) + ')';
    }
    function lum(hex) { var p = rgbOf(hex); return (p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11) / 255; }

    var wrap = document.createElement('div');
    wrap.className = 'gc';
    wrap.innerHTML = '<canvas></canvas><div class="gc-hint"></div>';
    api.el.appendChild(wrap);
    var cv = wrap.querySelector('canvas'), g = cv.getContext('2d'), hint = wrap.querySelector('.gc-hint');
    hint.textContent = api.touch ? 'Hold left or right to steer\nBoth sides at once to brake' : '← → or A D to steer\n↓ or Space to brake';
    var small = document.createElement('small');
    small.textContent = 'Turn hard to slide. A long slide gives a boost.';
    hint.appendChild(small);

    var W = 0, H = 0, dpr = 1, zoom = 1, zf = 1;           /* play area, pixel ratio, pixels per world unit, zoom out while boosting */
    var state = 'ready', time = 0, clock = 0;              /* clock runs always (for lights), time only while driving */

    /* sprites are drawn once, SS pixels per world unit, and then only copied */
    var SS = 2;
    function sprite(w, h, fn) {
        var c = document.createElement('canvas');
        c.width = Math.ceil(w * SS); c.height = Math.ceil(h * SS);
        var x = c.getContext('2d');
        x.scale(SS, SS);
        fn(x, w, h);
        c.uw = w; c.uh = h;
        return c;
    }
    function rr(x, a, b, w, h, r) {                        /* rounded box path */
        x.beginPath();
        x.moveTo(a + r, b); x.lineTo(a + w - r, b); x.quadraticCurveTo(a + w, b, a + w, b + r);
        x.lineTo(a + w, b + h - r); x.quadraticCurveTo(a + w, b + h, a + w - r, b + h);
        x.lineTo(a + r, b + h); x.quadraticCurveTo(a, b + h, a, b + h - r);
        x.lineTo(a, b + r); x.quadraticCurveTo(a, b, a + r, b);
        x.closePath();
    }
    function disc(x, a, b, r) { x.beginPath(); x.arc(a, b, r, 0, TAU); }
    function oval(x, a, b, rx, ry, rot) { x.beginPath(); x.ellipse(a, b, rx, ry, rot || 0, 0, TAU); }
