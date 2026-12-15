/* Eras Run: an endless three-lane runner down a stadium catwalk, seen from behind and above the pet (the cat, or the
   dog in dog mode). The run crosses twelve eras in order, about 22 seconds each, then starts again from the first one,
   faster. Each era has its own stage: catwalk colour and pattern, sky, lights, the crowd's wristband lights and its own
   drawings for the three kinds of hazard (a low one to jump, a lane blocker to steer around, a high bar to slide under).
   Beads lie along the lanes: every 13 make a friendship bracelet, which raises the score multiplier by one step.
   A hit costs a life, breaks the bead string and puts the multiplier back to 1.
   Score = distance x multiplier, plus 10 per bead and 130 per bracelet.

   The view is a cheap perspective on a 2D canvas (no WebGL). World units are lane widths: x across (lanes at -1, 0, 1),
   y up, z along the catwalk, with the pet at z = 0 and the camera D units behind it. A point is drawn at
       k = D / (z + D),  screen x = CX + (x - camX) * S0 * k,  screen y = HOR + (GY - HOR) * k - y * S0 * k
   where HOR is the horizon line, GY the ground line under the pet and S0 the pixels of one lane width at the pet.
   Hazards are sprites painted once per era and scaled by k.

   Fan game: album titles as plain text and own drawings only. No lyrics, no likeness, no logos.
   Uses the shell API of assets/js/games/arcade.js. Parts: see README.md in this folder. */
Arcade.register('eras-run', function (api) {
    'use strict';
    api.css(
        '.er { position: absolute; inset: 0; overflow: hidden; background: #111; touch-action: none; user-select: none;' +
        '  -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }' +
        '.er canvas { position: absolute; left: 0; top: 0; display: block; }' +
        '.er-hint { position: absolute; left: 50%; top: 40%; transform: translate(-50%, -50%); padding: 10px 18px; border-radius: 16px;' +
        '  background: #fff; box-shadow: 0 8px 24px rgba(15, 23, 42, .18); color: #1e3a8a; font-weight: 700; text-align: center;' +
        '  line-height: 1.45; white-space: pre-line; width: max-content; max-width: calc(100% - 32px); pointer-events: none; }' +
        '.er-hint small { display: block; margin-top: 4px; color: #5b6b80; font-weight: 600; font-size: .82rem; }' +
        '.er-hint[hidden] { display: none; }');

    /* difficulty. lives; v0, vmax: speed at the start and at most (lane widths per second); ramp: speed gained per second;
       gap0, gap1: seconds between two rows of hazards (shortest, longest) at the start speed and at the top speed;
       cap: highest multiplier; two, slide, combo: number of eras crossed before rows with two lanes blocked, high bars
       to slide under and mixed rows (a block next to a low hazard) may appear; beads: chance of a bead line per row;
       star: chance that an era holds a star */
    var LV = {
        easy:   { lives: 4, v0: 7.5,  vmax: 15.5, ramp: 0.018, gap0: [1.7, 2.5],  gap1: [1.15, 1.8], cap: 5, two: 99, slide: 3, combo: 6, beads: 0.55, star: 0.85 },
        normal: { lives: 3, v0: 10.5, vmax: 21,   ramp: 0.03,  gap0: [1.25, 1.9], gap1: [0.82, 1.3], cap: 6, two: 1,  slide: 1, combo: 3, beads: 0.45, star: 0.65 },
        hard:   { lives: 2, v0: 13,   vmax: 25,   ramp: 0.038, gap0: [1.0, 1.5],  gap1: [0.7, 1.1],  cap: 8, two: 0,  slide: 0, combo: 1, beads: 0.4,  star: 0.5 }
    };
    var L = LV[api.level()] || LV.normal;

    var TAU = 6.2832;
    var D = 8.5;                     /* camera distance behind the pet */
    var ZGEN = 66, ZFADE = 54;       /* hazards are made this far ahead, and fade in between the two */
    var CWH = 1.62;                  /* half the width of the catwalk */
    var BAND = 2;                    /* length of one floor band */
    var ERA_T = 22;                  /* seconds per era */
    var AIR = 0.54, JUMP_H = 1.25;   /* a jump: seconds in the air, height */
    var GRAV = 8 * JUMP_H / (AIR * AIR), JUMP_V = GRAV * AIR / 2, FALL = 15;
    var SLIDE_T = 0.62;              /* seconds a slide lasts */
    var LANE_V = 9.5;                /* lane changes: lane widths per second */
    var BUF = 0.16;                  /* a jump or slide asked this long before landing still counts */
    var BLINK_T = 1.6, STAR_T = 5;   /* seconds safe after a hit, seconds a star lasts */
    var STRING = 13, BEAD_PTS = 10, BRACELET_PTS = 130;
    var BANNER_T = 2.8;
    var T_ROW = 0, T_BEAD = 1, T_STAR = 2, T_GATE = 3;

    /* the twelve eras. name: the album title shown; col: the colour fans give it; chip: the same, bright enough for the
       dark HUD; acc: accent; sky: top and bottom; stands; floor: the crowd floor, far and near; cat: the two catwalk
       colours; pat: floor pattern (band, check, plank, plaid, dots); rail and bulb: the catwalk edge and its lights;
       lane: lane lines; crowd: wristband lights; bead: bead colours; ink: outlines of the hazards; halo: the edge
       around them; dark: 1 when the stage is dark; beam: the spotlights; motif: what the backdrop shows */
    var ERAS = [
        { name: 'Debut', col: '#4f9d69', chip: '#63c184', acc: '#f3e3a3', sky: ['#15403a', '#a5dba6'], stands: '#0d2a22',
          floor: ['#0b211b', '#16382d'], cat: ['#dfc993', '#ceb47c'], pat: 'plank', rail: '#3d7f54', bulb: '#eaffc9',
          lane: 'rgba(60,40,10,.28)', crowd: ['#8ff0ae', '#eaffc9', '#4fd08a'], bead: ['#4f9d69', '#f3e3a3', '#ffffff'],
          ink: '#1d2b21', halo: '#fffbe8', dark: 0, beam: '#d8ffd0', motif: 'butterfly' },
        { name: 'Fearless', col: '#d9a827', chip: '#f0c040', acc: '#fff3c0', sky: ['#2e1f08', '#f3cf66'], stands: '#241806',
          floor: ['#1d1305', '#36260a'], cat: ['#f5e1a0', '#e6c762'], pat: 'dots', rail: '#b98a1a', bulb: '#fff8dc',
          lane: 'rgba(90,60,0,.3)', crowd: ['#ffd966', '#fff3c0', '#f0b020'], bead: ['#b9801a', '#fff3c0', '#ffffff'],
          ink: '#2a1e08', halo: '#fffdf2', dark: 0, beam: '#fff0b0', motif: 'sparkle' },
        { name: 'Speak Now', col: '#8e5bb8', chip: '#b48ad8', acc: '#f0d8ff', sky: ['#251040', '#cba2e6'], stands: '#1a0c2c',
          floor: ['#160a26', '#2a1643'], cat: ['#dcc6ee', '#b990d8'], pat: 'check', rail: '#6f3f9a', bulb: '#f6e8ff',
          lane: 'rgba(50,20,80,.3)', crowd: ['#c08cf0', '#f0d8ff', '#9a5fd8'], bead: ['#8e5bb8', '#f0d8ff', '#ffffff'],
          ink: '#24113a', halo: '#ffffff', dark: 0, beam: '#ecd0ff', motif: 'petal' },
        { name: 'Red', col: '#c0262d', chip: '#ee4b52', acc: '#f3e4d3', sky: ['#3a0b10', '#f0a47c'], stands: '#260709',
          floor: ['#1f0608', '#3a0c10'], cat: ['#cf4046', '#b02a30'], pat: 'band', rail: '#f3e4d3', bulb: '#fff1e0',
          lane: 'rgba(255,235,220,.35)', crowd: ['#ff5a62', '#ffd0c0', '#e02a32'], bead: ['#f3e4d3', '#1e1b1c', '#ffffff'],
          ink: '#2a0d10', halo: '#fff3e6', dark: 0, beam: '#ffd0c0', motif: 'leaves' },
        { name: '1989', col: '#6fb7e6', chip: '#8fd0f8', acc: '#ffffff', sky: ['#3b8cd0', '#d4edfa'], stands: '#1c4a72',
          floor: ['#184264', '#2b6a9c'], cat: ['#eef7fc', '#c3e2f4'], pat: 'check', rail: '#2f7fb8', bulb: '#ffffff',
          lane: 'rgba(20,70,110,.25)', crowd: ['#bfe6ff', '#ffffff', '#6fb7e6'], bead: ['#2f7fb8', '#ff8fa8', '#ffe38a'],
          ink: '#12314a', halo: '#12314a', dark: 0, beam: '#ffffff', motif: 'gulls' },
        { name: 'reputation', col: '#1c1c1f', chip: '#c9ced4', acc: '#3fae6a', sky: ['#040405', '#18241d'], stands: '#0a0a0c',
          floor: ['#050506', '#0f1112'], cat: ['#2e2e33', '#1c1c1f'], pat: 'check', rail: '#c9ced4', bulb: '#3fae6a',
          lane: 'rgba(210,216,222,.4)', crowd: ['#e0e4e8', '#3fae6a', '#8f969d'], bead: ['#c9ced4', '#3fae6a', '#ffffff'],
          ink: '#dfe3e7', halo: '#dfe3e7', dark: 1, beam: '#58d68a', motif: 'lasers' },
        { name: 'Lover', col: '#f29ac0', chip: '#f7a8cb', acc: '#a8d8ff', sky: ['#f48fbd', '#fff2b8'], stands: '#8a4070',
          floor: ['#6f3259', '#96507c'], cat: ['#ffd9ea', '#cfe6fb'], pat: 'check', rail: '#f06fa8', bulb: '#fff7c0',
          lane: 'rgba(120,40,90,.22)', crowd: ['#ffb0d4', '#a8d8ff', '#fff2a0'], bead: ['#f06fa8', '#6fb8f0', '#fff2a0'],
          ink: '#5c2346', halo: '#ffffff', dark: 0, beam: '#ffffff', motif: 'clouds' },
        { name: 'folklore', col: '#9a9a98', chip: '#c2c2be', acc: '#f0f0ea', sky: ['#6a716f', '#d9dcd7'], stands: '#2a302d',
          floor: ['#262b28', '#3c433f'], cat: ['#cdcdc8', '#b4b4af'], pat: 'plank', rail: '#6f7672', bulb: '#fffbe8',
          lane: 'rgba(40,44,42,.25)', crowd: ['#f4f4ee', '#cfd6cc', '#fff3c8'], bead: ['#5f6a64', '#f4f4ee', '#ffffff'],
          ink: '#23272a', halo: '#f6f6f0', dark: 0, beam: '#f4f4ee', motif: 'pines' },
        { name: 'evermore', col: '#b5713c', chip: '#d98f55', acc: '#ecd3a4', sky: ['#4f2c14', '#ecba7e'], stands: '#28160a',
          floor: ['#221207', '#3e2411'], cat: ['#cf9058', '#a8632f'], pat: 'plaid', rail: '#5a3418', bulb: '#ffe2b0',
          lane: 'rgba(255,240,210,.3)', crowd: ['#ffb870', '#ffe2b0', '#e08a40'], bead: ['#ecd3a4', '#5a3418', '#ffffff'],
          ink: '#2a170a', halo: '#fff3dc', dark: 0, beam: '#ffe2b0', motif: 'willow' },
        { name: 'Midnights', col: '#27306b', chip: '#8f9af0', acc: '#c9b8f5', sky: ['#090c26', '#2a3476'], stands: '#070a1e',
          floor: ['#060819', '#0f1436'], cat: ['#34408f', '#252d6e'], pat: 'dots', rail: '#c9b8f5', bulb: '#f5e9b0',
          lane: 'rgba(201,184,245,.4)', crowd: ['#c9b8f5', '#8f9af0', '#f5e9b0'], bead: ['#c9b8f5', '#f5e9b0', '#ffffff'],
          ink: '#d8cff8', halo: '#d8cff8', dark: 1, beam: '#b8a8f0', motif: 'moon' },
        { name: 'The Tortured Poets Department', col: '#e8dfcf', chip: '#e8dfcf', acc: '#6b5d4d', sky: ['#c9bda8', '#f6f0e4'],
          stands: '#4a4035', floor: ['#443a30', '#6b5d4d'], cat: ['#f5efe3', '#e3d9c5'], pat: 'plank', rail: '#6b5d4d',
          bulb: '#fffaf0', lane: 'rgba(70,58,46,.25)', crowd: ['#fff8e8', '#e0d0b0', '#bfae90'],
          bead: ['#6b5d4d', '#2e2c3a', '#ffffff'], ink: '#3a3026', halo: '#3a3026', dark: 0, beam: '#ffffff', motif: 'pages' },
        { name: 'The Life of a Showgirl', col: '#f0792b', chip: '#ff9248', acc: '#7fd6c2', sky: ['#30100a', '#f0792b'],
          stands: '#2a0f06', floor: ['#220c05', '#4a1e0b'], cat: ['#f8a868', '#ee8a45'], pat: 'band', rail: '#7fd6c2',
          bulb: '#fff5d0', lane: 'rgba(60,20,0,.28)', crowd: ['#ffb070', '#7fd6c2', '#fff0c0'],
          bead: ['#7fd6c2', '#fff5e6', '#ffffff'], ink: '#2a1006', halo: '#fff5e6', dark: 0, beam: '#ffe0b0', motif: 'marquee' }
    ];
    var NERA = ERAS.length;

    /* the pet's colours come from the look the visitor picked (assets/css/common/cat.css) */
    var C = (function () {
        var cs = null;
        try { cs = getComputedStyle(document.documentElement); } catch (e) { /* ginger */ }
        function v(name, dflt) { var s = cs && cs.getPropertyValue('--' + name).trim(); return s || dflt; }
        var dog = document.documentElement.dataset.pet === 'dog';
        return { fur: v('fur-bot', '#f0932c'), light: v('fur-top', '#ffc06e'), head: v('head-top', '#ffc479'),
                 dark: v('fur-dark', '#de8a2c'), stripe: v('stripe', '#cf7419'), cream: v('cream', '#ffe9c9'),
                 tail: v('tail', '#f5a03c'), ear: v('ear', v('fur-dark', '#b97a33')), nose: v('nose', '#2b2220'),
                 line: '#3b2a1e', pad: dog ? v('nose', '#2b2220') : '#ef9fb0', dog: dog };
    })();
    var PET = C.dog ? 'dog' : 'cat';
    var FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    try { FONT = getComputedStyle(api.el).fontFamily || FONT; } catch (e) { /* the default */ }

    var wrap = document.createElement('div');
    wrap.className = 'er';
    wrap.innerHTML = '<canvas></canvas><div class="er-hint"></div>';
    api.el.appendChild(wrap);
    var cv = wrap.querySelector('canvas'), g = cv.getContext('2d'), hint = wrap.querySelector('.er-hint');
    hint.textContent = api.touch ? 'Swipe left or right to change lane\nSwipe up or tap to jump, swipe down to slide'
        : '← → change lane\n↑ or space jumps, ↓ slides';
    var small = document.createElement('small');
    small.textContent = '13 beads make a bracelet. Bracelets raise your score';
    hint.appendChild(small);

    /* ---------- state ---------- */
    var W = 0, H = 0, dpr = 1, HOR = 0, GY = 0, S0 = 100, CX = 0, camX = 0, zNear = -1.5, hudX = 0, hudW = 0;
    var state = 'ready', time = 0, dist = 0, cruise = L.v0, speedF = 1, speed = L.v0, scoreF = 0, bonus = 0, shown = -1;
    var lives = L.lives, mult = 1, beads = 0, beadCols = [], bracelets = [], beadsAll = 0;
    var curEra = 0, prevEra = 0, prevGateZ = -1e9, eraN = 0, eraClock = 0, gate = null, skyT = 0;
    var inv = 0, star = 0, shake = 0, overT = 0, ended = false, bannerT = 0, tipT = 0, tipText = '', tipSeen = {};
    var cele = 0, celeEra = 0, popT = 0;
    var pet = { lane: 1, x: 0, y: 0, vy: 0, air: false, slide: 0, keySlide: false, jumpBuf: 0, slideBuf: 0, lean: 0, ph: 0,
                slideK: 0, airK: 0, bump: 0 };
    var things = [], pool = [];
    var genZ = 0, genEra = 0, genN = 0, prevPass = 7, beadLane = 1, starLeft = false, cells = [0, 0, 0];
    var bd = [document.createElement('canvas'), document.createElement('canvas')], bdEra = [0, 1], floorGrad = [];
    for (var bi = 0; bi < STRING; bi++) beadCols.push(0);

    function lerp(a, b, t) { return a + (b - a) * t; }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    /* which era a spot on the catwalk belongs to: the next one beyond the gate ahead, the last one behind the gate
       just passed */
    function eraAt(wz) {
        if (gate && wz >= gate.wz) return gate.era;
        if (wz < prevGateZ) return prevEra;
        return curEra;
    }
    /* a small repeatable random number generator for the painted backdrops */
    var seedV = 1;
    function seed(n) { seedV = n >>> 0 || 1; }
    function sr() { seedV = (seedV * 1664525 + 1013904223) >>> 0; return seedV / 4294967296; }

    function fit(s) {
        W = s.w; H = s.h;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        HOR = Math.round(H * 0.3); GY = Math.round(H * 0.8);
        S0 = Math.min(W * 0.27, (GY - HOR) * 0.36);
        /* a phone held sideways (wide and short): the horizon just under the display band and the pet lower, with steeper
           lanes, so the catwalk, the pet and what comes are not tiny */
        if (W > H && H < 420) {
            HOR = Math.max(HUD_H + 4, Math.round(H * 0.24)); GY = Math.round(H * 0.87);
            S0 = Math.min(W * 0.27, (GY - HOR) * 0.46);
        }
        CX = W / 2;
        zNear = D * (GY - HOR) / (H - HOR) - D - 0.25;       /* where the floor leaves the bottom of the screen */
        hudW = Math.min(W, 460); hudX = Math.round((W - hudW) / 2);
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        cv.style.width = W + 'px'; cv.style.height = H + 'px';
        floorGrad.length = 0;
        buildBackdrop(bd[0], bdEra[0]);
        buildBackdrop(bd[1], bdEra[1]);
        placeCrowd();
        draw();
    }
