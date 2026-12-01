/* Secret ballots explained with the real numbers. Shared by the audience page (LV.voteStory: what this phone did with
   its vote, step by step, with the values it actually sent) and the projector (LV.mathLine, LV.short for
   45-ballot-show.js). The maths is in 15-ballot.js; this file only shows it. No secret is shown: the random r_j and w
   are gone once the ballot is made, and the decryption key x never leaves the projector's browser. */
(function (LV) {
    'use strict';
    var h = LV.h;

    /* a short form of a base64url value: the first 6 and the last 4 characters */
    LV.short = function (s) { return s && s.length > 12 ? s.slice(0, 6) + '…' + s.slice(-4) : String(s || ''); };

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
    function eqv(lhs, v) { return h('div.lv-eqv', {}, [M(lhs), h('span.lv-eqs', { text: '=' }), val(v)]); }
    function step(n, title, kids) {
        return h('section.lv-step', {}, [h('p.lv-step-h', {}, [h('span.lv-step-n', { text: String(n) }), title])].concat(kids));
    }
    function rule(s) { return h('p.lv-rule', {}, [M(s)]); }

    /* the sheet: a = the ballot activity (opts, pk), b = the ballot as sent ({c, p, s}), my = the answer */
    LV.voteStory = function (a, b, my) {
        var k = a.opts.length, bytes = JSON.stringify(b).length + 40;
        var vec = h('div.lv-vec', {}, a.opts.map(function (o, j) {
            return h('span.lv-vec-c' + (j === my ? '.is-one' : ''), {}, [h('span.lv-vec-l', { text: LV.LETTERS[j] }), h('span.lv-vec-v', { text: j === my ? '1' : '0' })]);
        }));
        var cts = h('div.lv-rows', {}, b.c.map(function (ct, j) {
            return h('div.lv-row' + (j === my ? '.is-one' : ''), {}, [h('span.lv-vec-l', { text: LV.LETTERS[j] }), eqv('A_' + (j + 1), ct[0]), eqv('B_' + (j + 1), ct[1])]);
        }));
        var prf = h('div.lv-rows', {}, b.p.map(function (p, j) {
            return h('div.lv-row', {}, [h('span.lv-vec-l', { text: LV.LETTERS[j] }), eqv('e_0', p[0]), eqv('e_1', p[1]), eqv('z_0', p[2]), eqv('z_1', p[3])]);
        }));
        var packet = h('pre.lv-packet', { text: '{ "t": "vote", "a": "' + a.id + '",\n  "c": {\n' +
            '    "c": [' + b.c.map(function (ct) { return '["' + LV.short(ct[0]) + '","' + LV.short(ct[1]) + '"]'; }).join(',\n          ') + '],\n' +
            '    "p": [ ' + k + ' × [e₀, e₁, z₀, z₁] ],\n' +
            '    "s": ["' + LV.short(b.s[0]) + '","' + LV.short(b.s[1]) + '"] } }' });
        return h('div.lv-story', {}, [
            h('p.lv-story-sub', {}, ['Curve P-256, base point ', M('G'), ', group order ', M('n'), '. The speaker’s laptop holds ', M('x'), ', everyone gets ', M('Y = x·G'), ':']),
            eqv('Y', a.pk),
            step(1, 'Your vote as a vector', [vec, rule('m = (' + a.opts.map(function (o, j) { return j === my ? '1' : '0'; }).join(', ') + ')')]),
            step(2, 'Encrypt every entry (exponential ElGamal)', [
                rule('r_j ← random in Z_n'), rule('A_j = r_j·G'), rule('B_j = m_j·G + r_j·Y'), cts,
                h('p.lv-story-sub', { text: 'All five look alike: nobody can tell which one holds the 1. The r values are already deleted.' })]),
            step(3, h('span', {}, ['Prove each ', M('m_j'), ' is 0 or 1 (zero knowledge OR proof)']), [
                rule('real side b = m_j:   w ← random,   t_b = (w·G, w·Y)'),
                rule('fake side 1−b:   pick e_{1−b}, z_{1−b},   t_{1−b} = (z·G − e·A_j,  z·Y − e·(B_j − (1−b)·G))'),
                rule('e = H(context, A_j, B_j, t_0, t_1)'),
                rule('e_b = e − e_{1−b},   z_b = w + e_b·r_j'),
                rule('check:   e_0 + e_1 = H(…)   with   t_i = z_i·G − e_i·A_j'), prf]),
            step(4, 'Prove the entries add up to 1', [
                rule('R = Σ r_j:   ΣA_j = R·G,   ΣB_j − G = R·Y'),
                rule('w ← random,   T = (w·G, w·Y),   e = H(context, ΣA, ΣB, T),   z = w + e·R'),
                eqv('e', b.s[0]), eqv('z', b.s[1])]),
            step(5, 'Sent to the server (' + bytes + ' bytes)', [packet,
                h('p.lv-story-sub', {}, ['The server only stores this. Opening it needs ', M('x'), ', and ', M('x'), ' is only on the speaker’s laptop.'])]),
            step(6, 'At the end', [
                rule('laptop adds all ballots:   (ΣA_j, ΣB_j) over every phone'),
                rule('ΣB_j − x·ΣA_j = t_j·G   →   try t = 0, 1, 2, … until it matches'),
                h('p.lv-story-sub', { text: 'Only the totals t are ever decrypted, never a single ballot.' })])
        ]);
    };
})(window.LV);
