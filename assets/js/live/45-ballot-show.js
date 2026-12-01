/* The projector's "Show the count" (V) for a secret ballot: a full screen that shows the ballots arriving, their
   proofs checked and their ciphertexts added into the running encrypted sums, then, after "Close and decrypt", how
   only the sums are decrypted (with the real points), and "Show the result" goes back to the result screen.
   40-present.js feeds it: LV.show.ballot(info) after each ballot is checked, LV.show.update(pv) on every redraw,
   LV.show.toggle() on the button and the key. It never sees the secret key: the decrypted points are recomputed
   from the counts the worker sent back (t·G). */
(function (LV) {
    'use strict';
    var h = LV.h, M = LV.mathLine, B = LV.ballot;
    if (!B) return;
    var FEED = 3;
    var S = { open: false, id: '', feed: [], sm: null, ok: 0, bad: 0, phase: '', el: null, raf: 0, timer: 0 };

    function pt(p) { try { return B._.encP(p); } catch (e) { return ''; } }   // '' for the point at infinity
    function val(s) { return s ? h('code.lv-val', { text: LV.short(s) }) : h('code.lv-val', { text: 'O' }); }

    function act() { var pv = LV.P.pv(); return pv && pv.s === 'live' && pv.ph === 'open' && pv.act && pv.act.type === 'ballot' ? pv.act : null; }

    /* ---------- fed by 40-present.js ---------- */
    LV.show = {
        ballot: function (info) {
            if (S.id !== info.id) { S.id = info.id; S.feed = []; }
            S.feed.unshift({ i: info.ok + info.bad, ok: info.good, c: info.b.c, p: info.b.p });
            if (S.feed.length > FEED) S.feed.length = FEED;
            S.sm = info.sm; S.ok = info.ok; S.bad = info.bad;
            if (S.open && !S.raf) S.raf = requestAnimationFrame(function () { S.raf = 0; draw(true); });
        },
        update: function () { if (S.open) { if (!act()) close(); else draw(false); } },
        toggle: function () { if (S.open) close(); else if (act()) { S.open = true; S.phase = ''; draw(false); } },
        isOpen: function () { return S.open; }
    };
    function close() {
        S.open = false; S.phase = '';
        clearInterval(S.timer); S.timer = 0;
        if (S.el && S.el.parentNode) S.el.parentNode.removeChild(S.el);
        S.el = null;
        if (LV.P.bar) LV.P.bar();
    }

    /* ---------- drawing ---------- */
    function draw(fresh) {
        var a = act();
        if (!a) return close();
        var st = LV.P.bs();
        if (st && st.id === a.id) { S.sm = st.sm; S.ok = st.ok; S.bad = st.bad; }
        var phase = a.n ? 'dec' : 'in';
        if (S.el && phase === S.phase && phase === 'dec') return;   // the decryption plays once
        S.phase = phase;
        var el = h('div.lv-show', { role: 'dialog', 'aria-label': 'How the secret ballot is counted' },
            phase === 'dec' ? decView(a) : inView(a, fresh));
        if (S.el && S.el.parentNode) S.el.parentNode.replaceChild(el, S.el); else LV.P.stage.appendChild(el);
        S.el = el;
    }

    function head(kicker, title, sub) {
        return h('div.lv-show-head', {}, [h('p.lv-scr-kicker', { text: kicker }), h('h1.lv-show-title', { text: title }), sub]);
    }

    /* while the ballots come in */
    function inView(a, fresh) {
        var k = a.opts.length;
        var feed = h('ol.lv-feed', {}, S.feed.map(function (f, n) {
            return h('li.lv-feed-c' + (f.ok ? '' : '.is-bad') + (n === 0 && fresh ? '.is-new' : ''), {}, [
                h('span.lv-feed-n', { text: 'ballot ' + f.i }),
                h('div.lv-feed-ct', {}, f.c.map(function (ct, j) {
                    return h('span.lv-feed-pair', {}, [M('(A_' + (j + 1) + ', B_' + (j + 1) + ')'), ' ', val(ct[0]), ' ', val(ct[1])]);
                })),
                h('span.lv-feed-st', {}, [f.ok ? '✓ ' : '✗ ', M(f.ok ? 'π: e_0 + e_1 = H(…), Σm_j = 1' : 'proof failed: not added')])
            ]);
        }));
        if (!S.feed.length) feed.appendChild(h('li.lv-feed-wait', { text: 'Waiting for the first ballot…' }));
        var sums = h('div.lv-sums', {}, a.opts.map(function (o, j) {
            var s = S.sm && S.sm.s[j];
            return h('div.lv-sum' + (fresh ? '.is-flash' : ''), {}, [
                h('span.lv-letter', { text: LV.LETTERS[j] }),
                h('span.lv-sum-t', { text: o }),
                h('span.lv-sum-v', {}, [M('ΣA_' + (j + 1)), ' ', val(s ? pt(s[0]) : ''), '  ', M('ΣB_' + (j + 1)), ' ', val(s ? pt(s[1]) : '')])
            ]);
        }));
        var btn = a.shown ? h('p.lv-show-wait', { text: 'Voting closed: decrypting the sums…' }) :
            h('button.lv-btn.lv-show-go', { type: 'button', text: 'Close voting and decrypt', onclick: function () { LV.P.send({ t: 'reveal' }); } });
        return [
            head('Secret ballot  ·  counting while encrypted', a.q, h('p.lv-show-f', {}, [M('ballot i, answer j:   (A_{ij}, B_{ij}) = (r_{ij}·G,  m_{ij}·G + r_{ij}·Y),   m_{ij} ∈ {0, 1}')])),
            h('div.lv-show-cols', {}, [
                h('section.lv-show-col', {}, [h('p.lv-show-h', { text: 'Arriving: proofs checked here' }), feed]),
                h('section.lv-show-col', {}, [h('p.lv-show-h', {}, ['Running sums, still encrypted  ·  ' + S.ok + ' added' + (S.bad ? ', ' + S.bad + ' rejected' : '')]),
                    sums,
                    h('p.lv-show-f', {}, [M('(ΣA_j, ΣB_j) = ((Σ_i r_{ij})·G,   t_j·G + (Σ_i r_{ij})·Y),   t_j = Σ_i m_{ij}')])])
            ]),
            h('div.lv-show-foot', {}, [btn, h('button.lv-btn.is-quiet', { type: 'button', text: 'Back (V)', onclick: close })])
        ];
    }

    /* after the tally: the decryption of each sum, the search for t, then the result */
    function decView(a) {
        var top = LV.ballotWin(a).top;
        /* only the winners' totals are shown here, as on the result screen: for the others even the points stay
           hidden, since t·G for a small t is easy to recompute and compare */
        var rows = a.opts.map(function (o, j) {
            var t = a.n[j], hide = top.indexOf(j) < 0, target = hide ? '' : t ? pt(B._.mulG(BigInt(t))) : '';
            var tv = h('span.lv-dec-t', { text: hide ? '?' : '0' }), pv = hide ? h('code.lv-val', { text: '••••••' }) : val(''), ok = h('span.lv-dec-ok');
            return { t: t, tv: tv, pv: pv, ok: ok, hide: hide, el: h('div.lv-dec', {}, [
                h('span.lv-letter', { text: LV.LETTERS[j] }),
                h('span.lv-sum-t', { text: o }),
                h('span.lv-dec-m', {}, [M('ΣB_' + (j + 1) + ' − x·ΣA_' + (j + 1)), ' = ', hide ? h('code.lv-val', { text: '••••••' }) : val(target)]),
                h('span.lv-dec-s', {}, [M('t·G'), ' = ', pv, ' ', h('span.lv-math', { text: 't = ' }), tv, ok])
            ]) };
        });
        /* try t = 0, 1, 2, … for every answer at once, as the laptop did (it took a few milliseconds) */
        var max = Math.max.apply(null, a.n.concat([1])), tick = 0, steps = Math.min(max, 40);
        clearInterval(S.timer);
        S.timer = setInterval(function () {
            tick++;
            var at = Math.round(tick * max / steps);
            rows.forEach(function (r) {
                if (r.hide) return;   // no ticking: when it stopped would give the count away
                var t = Math.min(at, r.t), p = t ? pt(B._.mulG(BigInt(t))) : '';
                r.tv.textContent = String(t);
                r.pv.textContent = p ? LV.short(p) : 'O';
                if (t === r.t && !r.ok.textContent) { r.ok.textContent = '  ✓'; r.el.classList.add('is-found'); }
            });
            if (tick >= steps) {
                clearInterval(S.timer); S.timer = 0; res.disabled = false;
                rows.forEach(function (r) { if (r.hide) r.ok.textContent = '  ✓ found'; });
            }
        }, 1600 / steps);
        var res = h('button.lv-btn.lv-show-go', { type: 'button', text: 'Show the result', disabled: true, onclick: close });
        return [
            head('Secret ballot  ·  decrypting only the sums', a.q, h('p.lv-show-f', {}, [M('ΣB_j − x·ΣA_j = t_j·G + R_j·Y − x·R_j·G = t_j·G   (Y = x·G)')])),
            h('div.lv-decs', {}, rows.map(function (r) { return r.el; })),
            h('p.lv-show-f', {}, [M('find t_j:   compare 0·G, 1·G, 2·G, …   (t_j ≤ ' + S.ok + ' ballots)')]),
            h('div.lv-show-foot', {}, [res])
        ];
    }
})(window.LV);
