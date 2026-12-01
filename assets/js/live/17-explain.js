/* Secret ballots explained as pictures, with the real values. Shared by the audience page (LV.voteStory: what this
   phone did with its vote, five small animated scenes) and the projector (LV.mathLine, LV.short for
   45-ballot-show.js). The maths is in 15-ballot.js; this file only shows it. No secret is shown: the random r_j and w
   are gone once the ballot is made, and the decryption key x never leaves the projector's browser. */
(function (LV) {
    'use strict';
    var h = LV.h;

    /* a short form of a base64url value: the first 5 and the last 3 characters */
    LV.short = function (s) { return s && s.length > 10 ? s.slice(0, 5) + '…' + s.slice(-3) : String(s || ''); };

    /* a line of maths from a small notation: X_j or X_{ij} is a subscript, X^2 a superscript, the rest stays. */
    LV.mathLine = function (s, cls) {
        var el = h('span.lv-math' + (cls ? '.' + cls : '')), re = /([_^])(\{[^}]*\}|[A-Za-z0-9])/g, last = 0, m;
        while ((m = re.exec(s))) {
            if (m.index > last) el.appendChild(document.createTextNode(s.slice(last, m.index)));
            el.appendChild(h(m[1] === '_' ? 'sub' : 'sup', { text: m[2].replace(/^\{|\}$/g, '') }));
            last = re.lastIndex;
        }
        if (last < s.length) el.appendChild(document.createTextNode(s.slice(last)));
        return el;
    };
    var M = LV.mathLine;
    function val(s) { return h('code.lv-val', { text: LV.short(s), title: s }); }

    /* one scene: a picture, a caption, one line of maths; i staggers the animation */
    function scene(i, caption, pic, math) {
        return h('section.lv-scene', { style: '--i:' + i }, [
            h('p.lv-scene-h', {}, [h('span.lv-step-n', { text: String(i + 1) }), caption]),
            pic, math ? h('p.lv-scene-m', {}, [M(math)]) : null]);
    }

    /* the sheet: a = the ballot activity (opts, pk, id), b = the ballot as sent ({c, p, s}), my = the answer */
    LV.voteStory = function (a, b, my) {
        var k = a.opts.length, bytes = JSON.stringify({ t: 'vote', a: a.id, c: b }).length;
        function tiles(locked) {
            return h('div.lv-tiles' + (locked ? '.is-locked' : ''), {}, a.opts.map(function (o, j) {
                var one = j === my;
                return h('div.lv-tile' + (one && !locked ? '.is-one' : ''), { style: '--j:' + j }, [
                    h('span.lv-tile-l', { text: LV.LETTERS[j] }),
                    locked ? h('span.lv-tile-lock', { text: '🔒' }) : h('span.lv-tile-v', { text: one ? '1' : '0' }),
                    locked ? h('span.lv-tile-c', {}, [val(b.c[j][0]), val(b.c[j][1])]) : null]);
            }));
        }
        var env = h('div.lv-env-big', {}, [
            h('div.lv-env-locks', { text: new Array(k + 1).join('🔒') }),
            h('div.lv-seal', {}, [h('span.lv-seal-t', { text: 'ZK ✓' }), h('span.lv-seal-s', { text: 'each 0 or 1 · one 1' })]),
            h('div.lv-env-vals', {}, [M('e'), ' ', val(b.s[0]), '  ', M('z'), ' ', val(b.s[1])])]);
        var trip = h('div.lv-trip', {}, [
            h('div.lv-trip-end', {}, [h('span.lv-trip-i', { text: '📱' }), h('span', { text: 'you' })]),
            h('div.lv-trip-track', {}, [h('span.lv-trip-env', { text: '✉️' }), h('span.lv-trip-b', { text: bytes + ' bytes' })]),
            h('div.lv-trip-end', {}, [h('span.lv-trip-i', { text: '🗄️' }), h('span', { text: 'server' })])]);
        var sees = h('div.lv-sees', {}, [h('span', { text: 'The server sees:' }), h('span.lv-sees-l', { text: new Array(k + 1).join('🔒') }), h('span', { text: 'no key, no peek' })]);
        var bytesBox = h('details.lv-bytes', {}, [h('summary', { text: 'See the exact bytes' }),
            h('pre.lv-packet', { text: JSON.stringify({ t: 'vote', a: a.id, c: b }, null, 1) })]);
        var sum = h('div.lv-sumpic', {}, [
            h('span.lv-sumpic-l', { text: '🔒' }), h('span.lv-sumpic-op', { text: '+' }), h('span.lv-sumpic-l', { text: '🔒' }),
            h('span.lv-sumpic-op', { text: '+ … =' }), h('span.lv-sumpic-l.is-big', { text: '🔒' }), h('span.lv-sumpic-op', { text: '→ 🔑 →' }),
            h('span.lv-sumpic-n', {}, [M('t')])]);
        return h('div.lv-story', {}, [
            scene(0, 'Your pick', tiles(false), 'm = (' + a.opts.map(function (o, j) { return j === my ? '1' : '0'; }).join(', ') + ')'),
            scene(1, 'Locked with the speaker’s key', h('div', {}, [h('p.lv-keyline', {}, ['🔑 ', M('Y'), ' ', val(a.pk)]), tiles(true)]), 'lock(m_j) = (r_j·G,  m_j·G + r_j·Y)'),
            scene(2, 'Sealed with a zero knowledge proof', env, 'proves m_j ∈ {0,1} and Σm_j = 1, shows nothing else'),
            scene(3, 'Sent', h('div', {}, [trip, sees, bytesBox]), null),
            scene(4, 'At the end: added while locked, only the total opened', sum, 'Σ lock(m) = lock(Σ m)   →   x opens only the sum')
        ]);
    };
})(window.LV);
