/* Quick Change: a backstage dress-up game about the quick costume changes of a big tour. The curtain is closed, the
   sign names the next era, and the rack shows outfit pieces. Pick the three pieces of that era (head, body and one
   extra: boots or something to hold) before the bar runs out. Then the curtain opens and the pet walks out in
   whatever it is wearing by then. Three missed changes end the show.
   Score per change made in time: (100 + up to 100 for the time left) x the perfect streak (x1 to x5).
   The pet is drawn in the canvas from the corner pet's shapes and the colours of the chosen look (a dog in dog mode).
   Every piece has one drawing function, used for its card and on the pet.
   The parts of this folder are joined in name order into one script (see README.md here).
   Uses the shell API of assets/js/games/arcade.js. */
Arcade.register('quick-change', function (api) {
    'use strict';
    api.css(
        '.qc { position: absolute; inset: 0; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none;' +
        '  -webkit-touch-callout: none; background: #2a2533; cursor: default; }' +
        '.qc canvas { position: absolute; left: 0; top: 0; display: block; }' +
        '.qc-hint { position: absolute; left: 50%; transform: translate(-50%, -50%); padding: 10px 16px; border-radius: 14px;' +
        '  background: #fff; box-shadow: 0 8px 24px rgba(15, 23, 42, .3); color: #2b2118; font-weight: 700; text-align: center;' +
        '  line-height: 1.4; white-space: pre-line; width: max-content; max-width: calc(100% - 28px); box-sizing: border-box; pointer-events: none; }' +
        '.qc-hint small { display: block; margin-top: 4px; color: #5f5648; font-weight: 600; font-size: .82rem; }' +
        '.qc-hint[hidden] { display: none; }');

    /* difficulty: cards on the rack at the start, one more every `grow` changes up to `max`; seconds to pick: `time`
       at the start, `shrink` less each change down to `min`, from there `late` less each change down to `floor`;
       seconds a wrong pick costs; lives; how much more often a decoy comes from an era of a near colour (0: never);
       how strongly the closed curtain takes the era's colour; colour: the sign is in the era's colour and every card
       has a stripe in the colour of its era; the change from which each twist may come: a face down card (flip),
       the rack mixed up once (mix), the rack rolling sideways (roll) */
    var LV = {
        easy:   { cards: 6,  grow: 5, max: 8,  time: 9,   shrink: 0.2, min: 6,   late: 0.08, floor: 3.2, miss: 0.6, lives: 3, near: 0, wash: 0.85, colour: true,  flip: 9, mix: 13, roll: 17 },
        normal: { cards: 9,  grow: 3, max: 12, time: 7.5, shrink: 0.2, min: 4.4, late: 0.06, floor: 2.8, miss: 0.9, lives: 3, near: 2, wash: 0.85, colour: true,  flip: 5, mix: 8,  roll: 11 },
        hard:   { cards: 12, grow: 1, max: 12, time: 6.4, shrink: 0.2, min: 3.6, late: 0.05, floor: 2.6, miss: 1.1, lives: 3, near: 8, wash: 0.45, colour: false, flip: 2, mix: 4,  roll: 6 }
    };
    var L = LV[api.level()] || LV.normal;
    var BASE = 100, BONUS = 100, MAXMULT = 5;              /* points per change, most points for time left, top streak */
    var TAU = 6.2832;
    var DOG = document.documentElement.dataset.pet === 'dog';
    var PET = DOG ? 'dog' : 'cat';
    var SLOTS = ['head', 'body', 'extra'], SLOTNAME = { head: 'Head', body: 'Body', extra: 'Extra' };

    /* the twelve eras: the text on the sign, the colour (c), a darker and a lighter shade (d, l), accents (a, a2),
       the colour of the stage lights, and the eras whose colours are easy to mix up with it (decoys on Hard) */
    var ERAS = [
        { id: 'debut',      name: 'Debut',                         c: '#4f9d69', d: '#2f6e47', l: '#b4dfc1', a: '#fff7d6', a2: '#8a5a2b', light: '#5fd088', near: ['y1989', 'reputation'] },
        { id: 'fearless',   name: 'Fearless',                      c: '#d9a827', d: '#9a7410', l: '#f6dc8a', a: '#fff7d6', a2: '#8a5a2b', light: '#ffd24a', near: ['evermore', 'showgirl', 'ttpd'] },
        { id: 'speaknow',   name: 'Speak Now',                     c: '#8e5bb8', d: '#5e3585', l: '#cdb0e6', a: '#ffd24a', a2: '#3f8a52', light: '#b07ae0', near: ['lover', 'midnights'] },
        { id: 'red',        name: 'Red',                           c: '#c0262d', d: '#7d1218', l: '#f08a8f', a: '#1c1c1f', a2: '#ffffff', light: '#ff4a52', near: ['showgirl', 'lover'] },
        { id: 'y1989',      name: '1989',                          c: '#6fb7e6', d: '#3d83b3', l: '#cfe9fa', a: '#ffffff', a2: '#ffe27a', light: '#7fc9f7', near: ['midnights', 'debut'] },
        { id: 'reputation', name: 'reputation',                    c: '#1c1c1f', d: '#0b0b0d', l: '#c3c8d0', a: '#1f5a3c', a2: '#7ee08a', light: '#b4bcc6', near: ['midnights', 'folklore'] },
        { id: 'lover',      name: 'Lover',                         c: '#f29ac0', d: '#c9628f', l: '#fbd3e4', a: '#a9d4f5', a2: '#fbe58a', light: '#ff9ccb', near: ['speaknow', 'red'] },
        { id: 'folklore',   name: 'folklore',                      c: '#9a9a98', d: '#63635f', l: '#d0d0cc', a: '#ffffff', a2: '#4b4b48', light: '#cdcdc9', near: ['ttpd', 'reputation'] },
        { id: 'evermore',   name: 'evermore',                      c: '#b5713c', d: '#7a4520', l: '#dcb98c', a: '#c9a14a', a2: '#6b4a2b', light: '#e89550', near: ['showgirl', 'fearless'] },
        { id: 'midnights',  name: 'Midnights',                     c: '#27306b', d: '#141a44', l: '#b9a6e8', a: '#ffffff', a2: '#f3eefc', light: '#5a6ad8', near: ['y1989', 'reputation', 'speaknow'] },
        { id: 'ttpd',       name: 'The Tortured Poets Department', c: '#e8dfcf', d: '#6b5d4d', l: '#f7f2e8', a: '#2b2320', a2: '#b9a98f', light: '#f1e6cf', near: ['folklore', 'fearless'] },
        { id: 'showgirl',   name: 'The Life of a Showgirl',        c: '#f0792b', d: '#b04d10', l: '#7fd6c2', a: '#ffa862', a2: '#ffe27a', light: '#ff8f45', near: ['evermore', 'fearless', 'red'] }
    ];
    var ERA = {};
    ERAS.forEach(function (e) { ERA[e.id] = e; });

    var wrap = document.createElement('div');
    wrap.className = 'qc';
    wrap.innerHTML = '<canvas></canvas><div class="qc-hint"></div>';
    api.el.appendChild(wrap);
    var cv = wrap.querySelector('canvas'), g = cv.getContext('2d'), hint = wrap.querySelector('.qc-hint');
    hint.textContent = 'Dress the ' + PET + ' for the era on the sign\n' +
        (api.touch ? 'Tap its three pieces: head, body and one extra' : 'Pick its three pieces: number keys, arrows and Enter, or the mouse');
    var small = document.createElement('small');
    small.textContent = 'Be done before the bar runs out. ' + (api.touch ? 'Tap to start' : 'Press a key or click to start');
    hint.appendChild(small);
    var FONT = getComputedStyle(api.el).fontFamily || 'sans-serif';

    /* ---------- state ---------- */
    var W = 0, H = 0, dpr = 1, wide = false;
    var stageH = 0, valH = 0, floorY = 0, crowdH = 0, pillar = 0, barY = 0, barH = 12;
    var Z = { x: 0, y: 0, w: 0, h: 0 }, R = { x: 0, y: 0, w: 0, h: 0 };   /* the pet's corner and the rack */
    var petS = 1, petX = 0, petY = 0, stageS = 1;          /* scale and place of the pet backstage, scale on stage */
    var state = 'ready';                                   /* ready, deal, pick, show, over */
    var round = 0, era = ERAS[0], shown = ERAS[0], order = [], lastEra = -1;
    var lives = L.lives, score = 0, streak = 0, bestStreak = 0, made = 0, clean = true;
    var total = 1, left = 1, clock = 0;                    /* seconds for this change, seconds left, running time */
    var outfit = { head: null, body: null, extra: null }, pop = { head: 0, body: 0, extra: 0 };
    var worn = { head: null, body: null, extra: null }, wornBad = false;   /* what walks out on stage */
    var cards = [], cols = 3, rows = 2, cw = 80, ch = 80, gap = 8, gx0 = 0, gy0 = 0, railH = 0;
    var focus = -1, kbd = false;
    var twist = { flip: 0, mix: false, roll: false }, mixed = false, rollOff = 0, rollV = 0, seen = { flip: false, mix: false, roll: false };
    var showT = 0, showOk = false, gained = 0, gainedMult = 1, open = 0, prepared = false, ended = false;
    var note = '', noteT = 0;
    var lifeT = 0;                                         /* a lost heart blinks for a moment */

    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
    function rnd(n) { return Math.floor(Math.random() * n); }
    function shuffled(a) {
        a = a.slice();
        for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
        return a;
    }
    function rgb(hex) { return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]; }
    function mix(a, b, k) {                                /* colour a moved towards colour b by k (0 to 1), as #rrggbb */
        var x = rgb(a), y = rgb(b), s = '#';
        for (var i = 0; i < 3; i++) s += ('0' + Math.round(x[i] + (y[i] - x[i]) * k).toString(16)).slice(-2);
        return s;
    }
    function alpha(hex, a) { var x = rgb(hex); return 'rgba(' + x[0] + ',' + x[1] + ',' + x[2] + ',' + a + ')'; }
    function isLight(hex) { var x = rgb(hex); return x[0] * 0.299 + x[1] * 0.587 + x[2] * 0.114 > 150; }
    function sheet(w, h, old) {                            /* an off screen canvas of w x h CSS pixels (old: one to use again) */
        var pw = Math.max(1, Math.round(w * dpr)), ph = Math.max(1, Math.round(h * dpr));
        if (old && old.cv.width === pw && old.cv.height === ph) {
            old.g.setTransform(1, 0, 0, 1, 0, 0); old.g.globalAlpha = 1; old.g.clearRect(0, 0, pw, ph);
            old.g.setTransform(dpr, 0, 0, dpr, 0, 0);
            return old;
        }
        var c = document.createElement('canvas');
        c.width = pw; c.height = ph;
        var x = c.getContext('2d');
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
        x.lineJoin = 'round'; x.lineCap = 'round';
        return { cv: c, g: x, w: w, h: h };
    }
