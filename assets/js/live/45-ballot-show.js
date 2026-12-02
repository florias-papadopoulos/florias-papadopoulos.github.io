/* The projector's "Show the count" (V) for a secret ballot, as an animated picture with the real values: envelopes
   (ballots) fly in, pass the zero knowledge check (✓ or ✗), and each accepted one drops a lock into EVERY team's
   chest (it holds an encryption for each answer, so nobody sees where the vote went); the chests show the running
   encrypted sums. "Decrypt" closes the voting, the key opens the chests: the winner's shows its total, the others
   stay shut ("?"), as on the result screen; "Show the result" goes back to it.
   40-present.js feeds it: LV.show.ballot(info) after each ballot is checked, LV.show.update() on every redraw,
   LV.show.toggle() on the button and the key. It never sees the secret key. */
(function (LV) {
    'use strict';
    var h = LV.h, M = LV.mathLine, B = LV.ballot;
    if (!B) return;
    var S = { open: false, id: '', last: [], q: [], playing: 0, sm: null, ok: 0, bad: 0, phase: '', el: null, ui: null };

    function pt(p) { try { return B._.encP(p); } catch (e) { return ''; } }   // '' for the point at infinity
    function act() { var pv = LV.P.pv(); return pv && pv.s === 'live' && pv.ph === 'open' && pv.act && pv.act.type === 'ballot' ? pv.act : null; }
    function later(f, ms) { var id = S.id; setTimeout(function () { if (S.open && S.id === id && S.ui) f(); }, ms); }

    /* ---------- fed by 40-present.js ---------- */
    LV.show = {
        ballot: function (info) {
            if (S.id !== info.id) { S.id = info.id; S.last = []; S.q = []; }
            var f = { i: info.ok + info.bad, ok: info.good, c: info.b.c, sm: info.sm, nOk: info.ok, nBad: info.bad };
            S.last.unshift(f); if (S.last.length > 4) S.last.length = 4;
            S.sm = info.sm; S.ok = info.ok; S.bad = info.bad;
            if (S.open && S.phase === 'in') { S.q.push(f); if (!S.playing) play(); }
        },
        update: function () { if (S.open) { if (!act()) close(); else draw(); } },
        toggle: function () { if (S.open) close(); else if (act()) { S.open = true; S.phase = ''; draw(); } },
        isOpen: function () { return S.open; }
    };
    function close() {
        S.open = false; S.phase = ''; S.q = []; S.playing = 0; S.ui = null;
        if (S.el && S.el.parentNode) S.el.parentNode.removeChild(S.el);
        S.el = null;
        if (LV.P.bar) LV.P.bar();
    }

    /* ---------- the picture ---------- */
    function draw() {
        var a = act();
        if (!a) return close();
        var st = LV.P.bs();
        if (st && st.id === a.id) { S.id = a.id; S.sm = st.sm; S.ok = st.ok; S.bad = st.bad; }
        var phase = a.n ? 'dec' : 'in';
        if (S.el && phase === S.phase) { if (phase === 'in') foot(a); return; }   // built once per phase, then updated
        S.phase = phase; S.q = []; S.playing = 0;
        var el = h('div.lv-show' + (phase === 'dec' ? '.is-dec' : ''), { role: 'dialog', 'aria-label': 'How the secret ballot is counted' });
        S.ui = build(a, el, phase);
        if (S.el && S.el.parentNode) S.el.parentNode.replaceChild(el, S.el); else LV.P.stage.appendChild(el);
        S.el = el;
        if (phase === 'dec') openChests(a);
    }

    function build(a, el, phase) {
        var ui = { chests: [], feed: h('ol.lv-flight'), gate: h('div.lv-gate', {}, [h('span.lv-gate-i', { text: '🛡️' }), h('span.lv-gate-t', { text: 'ZK check' }), h('span.lv-gate-s')]), foot: h('div.lv-show-foot') };
        S.last.slice().reverse().forEach(function (f) { ui.feed.insertBefore(card(f), ui.feed.firstChild); });
        var chests = h('div.lv-chests' + (a.opts.length > 5 ? '.is-many' : ''), { style: '--k:' + a.opts.length }, a.opts.map(function (o, j) {
            var c = { n: h('span.lv-chest-n'), v: h('code.lv-val'), lid: h('span.lv-chest-lid', { text: '🔒' }), t: h('span.lv-chest-t'), drop: h('span.lv-chest-drop', { text: '🔒' }) };
            c.el = h('div.lv-chest', { style: '--j:' + j }, [
                h('span.lv-chest-l', { text: LV.LETTERS[j] }), c.drop, c.lid, c.t,
                h('span.lv-chest-name', { text: o }), c.n, h('span.lv-chest-sum', {}, [M('ΣB_{' + (j + 1) + '}'), ' ', c.v])]);
            ui.chests.push(c);
            return c.el;
        }));
        ui.count = function (sm, nOk) {
            ui.chests.forEach(function (c, j) {
                c.n.textContent = LV.plural(nOk, 'lock', 'locks') + ' inside';
                var p = sm && sm.s[j] ? pt(sm.s[j][1]) : '';
                c.v.textContent = p ? LV.short(p) : 'O'; c.v.title = p;
            });
        };
        ui.count(S.sm, S.ok);
        var title = phase === 'dec' ? 'Opening only the totals' : 'Counting while locked';
        var math = phase === 'dec' ? 'ΣB_j − x·ΣA_j = t_j·G   →   t_j' : '🔒 + 🔒 = 🔒 :   (A, B) + (A′, B′) = (A + A′, B + B′)   adds the votes inside';
        el.appendChild(h('div.lv-show-head', {}, [h('p.lv-scr-kicker', { text: 'Secret ballot  ·  ' + title }), h('h1.lv-show-title', { text: a.q })]));
        el.appendChild(h('div.lv-pipe', {}, phase === 'dec'
            ? [h('div.lv-keyfly', {}, [h('span.lv-keyfly-i', { text: '🔑' }), h('span.lv-keyfly-t', {}, [M('x'), ' only on this laptop'])]), chests]
            : [h('div.lv-flight-box', {}, [ui.feed]), ui.gate, chests]));
        el.appendChild(h('p.lv-show-f', {}, [M(math)]));
        el.appendChild(ui.foot);
        foot(a, ui);
        return ui;
    }
    function foot(a, ui) {
        ui = ui || S.ui;
        if (!ui) return;
        LV.clear(ui.foot);
        if (S.phase === 'dec' || a.n) {
            ui.res = h('button.lv-btn.lv-show-go', { type: 'button', text: 'Show the result', disabled: true, onclick: close });
            ui.foot.appendChild(ui.res);
        } else if (a.shown) ui.foot.appendChild(h('p.lv-show-wait', { text: 'Voting closed: opening the totals…' }));
        else ui.foot.appendChild(h('button.lv-btn.lv-show-go', { type: 'button', text: '🔑 Close voting and decrypt', onclick: function () { LV.P.send({ t: 'reveal' }); } }));
        ui.foot.appendChild(h('button.lv-btn.is-quiet', { type: 'button', text: 'Back (V)', onclick: close }));
    }

    /* an envelope: its number, a lock per answer with the first characters of each B_j */
    function card(f) {
        return h('li.lv-fenv' + (f.ok ? '.is-ok' : '.is-bad'), {}, [
            h('span.lv-fenv-i', { text: '✉️' }),
            h('span.lv-fenv-n', { text: '#' + f.i }),
            h('span.lv-fenv-c', {}, f.c.map(function (ct) { return h('code.lv-val', { text: ct[1].slice(1, 5) }); })),
            h('span.lv-fenv-st', { text: f.ok ? '✓' : '✗' })]);
    }

    /* ---------- one envelope arriving: fly in, the check, a lock into every chest ---------- */
    function play() {
        var f = S.q.shift(), ui = S.ui;
        if (!f || !ui || S.phase !== 'in') { S.playing = 0; return; }
        S.playing = 1;
        var fast = S.q.length > 3, el = card(f);
        el.classList.add('is-fly');
        ui.feed.insertBefore(el, ui.feed.firstChild);
        while (ui.feed.children.length > 4) ui.feed.removeChild(ui.feed.lastChild);
        later(function () {
            el.classList.add('is-checked');
            ui.gate.classList.remove('is-ok', 'is-bad'); void ui.gate.offsetWidth;
            ui.gate.classList.add(f.ok ? 'is-ok' : 'is-bad');
            ui.gate.lastChild.textContent = f.ok ? '✓ proof holds' : '✗ rejected';
        }, fast ? 60 : 550);
        later(function () {
            if (f.ok) ui.chests.forEach(function (c) { c.el.classList.remove('is-drop'); void c.el.offsetWidth; c.el.classList.add('is-drop'); });
            ui.count(f.sm, f.nOk);
        }, fast ? 120 : 1000);
        later(play, fast ? 180 : 1500);
    }

    /* ---------- the key opens the chests: the winner's total, the others stay shut ---------- */
    function openChests(a) {
        var ui = S.ui, top = LV.ballotWin(a).top;
        ui.chests.forEach(function (c, j) {
            var win = top.indexOf(j) >= 0;
            later(function () {
                c.el.classList.add(win ? 'is-open' : 'is-shut');
                c.lid.textContent = win ? '🔓' : '🔒';
                c.t.textContent = win ? String(a.n[j]) : '?';
                if (win) c.n.textContent = (a.counted ? Math.round(100 * a.n[j] / a.counted) : 0) + '%  ·  ' + LV.plural(a.n[j], 'vote', 'votes');
            }, 900 + 350 * j);
        });
        later(function () { if (ui.res) ui.res.disabled = false; }, 1100 + 350 * a.opts.length);
    }
})(window.LV);
