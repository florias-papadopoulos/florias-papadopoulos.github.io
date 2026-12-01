/* The presenter's live page /live/present/#<code> (layouts/live/present.html): the projector view (big and clean, for a
   browser window next to the slides) or the remote (the same page on the presenter's phone, 42-remote.js). Both are
   presenter connections to the session and send the same commands; every change comes back to all of them, and to
   every phone, from the worker.
   Keys on the projector: right arrow or Page Down: next activity (or start); left or Page Up: back; R: reveal the
   results (Shift+R hides them); Q: the QR code; L: the quiz ranking; Escape: close the activity (phones show "next
   question coming"); P: quick poll; F: full screen; ?: these keys.
   A secret ballot is counted here, on the projector (never on the remote): this page makes the ballot's key pair,
   keeps the secret key in this browser's localStorage (deleted after two days), checks the proofs of every ballot
   as it arrives and, once the ballot is closed, decrypts only the sums and sends the counts ("tally"). */
(function (LV) {
    'use strict';
    var root = LV.root;
    if (!root || !root.classList.contains('lv-pres')) return;
    var h = LV.h, app = LV.$('lv-app');
    window.addEventListener('hashchange', function () { location.reload(); });

    if (!LV.end) { app.appendChild(h('p.lv-plain', { text: 'Audience mode is not set up yet (params.liveEndpoint in config.yml).' })); return; }
    var name = LV.code();
    if (!name) {
        app.appendChild(h('p.lv-plain', {}, ['Open this page from the ', h('a', { href: LV.base + 'admin/', text: 'presenter page' }), '.']));
        return;
    }
    /* the audience link carries the join secret, which the worker sends with the presenter view (pv.join) */
    var pv = null, conn = null, mode = '', link = '', joinK = null, bigQr = null;
    var allTeams = {};  // counted secret ballots whose other answers are shown too (A), by activity id; this tab only
    var stage, screen, corner, cornerQr, cornerLink, cornerN, overlay, overlayQr, overlayLink, floats, bar, toast, remoteBox, help, quickBox;
    if (!LV.key()) LV.keyForm(app, '', start);
    else start();

    function start() {
        LV.clear(app);
        var small = Math.min(window.screen.width || innerWidth, window.screen.height || innerHeight) < 700;
        mode = LV.get('live-mode') || (matchMedia('(pointer: coarse)').matches && small ? 'remote' : 'screen');
        build();
        conn = LV.connect(name, 'p', { hello: function () { return { t: 'hi', key: LV.key() }; }, message: message, status: status });
        LV.P = { send: send, name: name, setMode: setMode, quick: openQuick, stage: stage, pv: function () { return pv; }, bs: function () { return bs; }, bar: function () { if (pv) drawBar(); } };
    }
    function send(m) { if (!conn || !conn.send(m)) { say('Not connected right now.'); return false; } return true; }

    /* ---------- the page ---------- */
    function build() {
        screen = h('div.lv-screen');
        cornerN = h('span.lv-corner-n');
        cornerQr = h('span.lv-corner-qr');
        cornerLink = h('span');
        corner = h('div.lv-corner', { hidden: true }, [cornerQr, h('span.lv-corner-text', {}, [cornerLink, cornerN])]);
        overlayQr = h('span.lv-qr-huge-box');
        overlayLink = h('p.lv-scr-link');
        overlay = h('div.lv-qr-overlay', { hidden: true, onclick: function () { send({ t: 'qr', on: false }); } }, [overlayQr, overlayLink]);
        floats = h('div.lv-floats', { 'aria-hidden': 'true' });
        toast = h('p.lv-toast', { role: 'status' });
        bar = h('nav.lv-controls', { 'aria-label': 'Controls' });
        help = h('div.lv-help', { hidden: true, onclick: function () { help.hidden = true; } }, [h('div.lv-help-box', {}, [
            h('h2', { text: 'Keys' }),
            h('dl', {}, [['→  or  Page Down', 'Next activity (or start)'], ['←  or  Page Up', 'Back'], ['R', 'Reveal the results (Shift+R hides them)'], ['A', 'Secret ballot: show all answers or only the winner'], ['V', 'Secret ballot: show how it is counted'],
                ['Q', 'Show or hide the QR code'], ['L', 'Quiz ranking'], ['Esc', 'Close the activity: phones show “next question coming”'],
                ['H', 'Shared cipher: give a hint'], ['P', 'Quick poll'], ['F', 'Full screen'], ['?', 'This list']].reduce(function (a, r) { return a.concat([h('dt', { text: r[0] }), h('dd', { text: r[1] })]); }, [])),
            h('p.lv-sub', { text: 'On your phone, open this same page for the remote, with the questions to approve.' })])]);
        stage = h('div.lv-stage', {}, [screen, corner, overlay, floats, bar, toast, help]);
        remoteBox = h('div.lv-remote-box');
        app.appendChild(stage);
        app.appendChild(remoteBox);
        setMode(mode);
    }
    function setMode(m) {
        mode = m;
        LV.set('live-mode', m === 'remote' ? 'remote' : 'screen');
        root.classList.toggle('is-remote', m === 'remote');
        stage.hidden = m === 'remote';
        remoteBox.hidden = m !== 'remote';
        draw();
    }

    /* the QR codes and the short link, made again when the join secret changes (or first arrives) */
    function setLink(k) {
        if (k === joinK) return;
        joinK = k;
        link = k ? LV.link(name, k) : '';
        bigQr = link ? LV.qrImg(link, 'lv-qr-big') : null;
        LV.clear(cornerQr); LV.clear(overlayQr);
        if (link) { cornerQr.appendChild(LV.qrImg(link, 'lv-qr-small')); overlayQr.appendChild(LV.qrImg(link, 'lv-qr-huge')); }
        LV.clear(cornerLink); LV.clear(overlayLink);
        if (link) { LV.linkParts(link).forEach(function (x) { cornerLink.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); }); LV.linkParts(link).forEach(function (x) { overlayLink.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); }); }
        else cornerLink.textContent = overlayLink.textContent = 'No link yet: save the talk on the presenter page.';
    }

    /* ---------- drawing ---------- */
    function fixTime(v) { if (v && v.act && v.act.left !== undefined) v.act.end = Date.now() + v.act.left; }
    function now(v) { if (v && v.act && v.act.end) v.act.left = Math.max(0, v.act.end - Date.now()); }
    function draw() {
        if (!pv) return;
        LV.stopTicks();
        now(pv);
        document.title = (pv.test ? 'Rehearsal: ' : '') + (pv.title || name) + ' · present';
        if (mode === 'remote') { LV.clear(remoteBox).appendChild(LV.remote(pv)); return; }
        ballotSync();
        LV.clear(screen).appendChild(LV.screen(pv, { link: link, qr: bigQr, timeUp: timeUp, ballot: ballotLine(), all: !!(pv.act && allTeams[pv.act.id]) }));
        var open = pv.s === 'live' && pv.ph === 'open' && pv.act && !pv.board;
        corner.hidden = !open || pv.qr;
        cornerN.textContent = LV.plural(pv.n || 0, 'person', 'people');
        overlay.hidden = !pv.qr;
        drawBar();
        if (LV.show) LV.show.update();
    }
    function timeUp() {
        /* the projector reveals a quiz by itself when its time is up */
        var a = pv && pv.act;
        if (mode === 'screen' && a && a.type === 'quiz' && !a.shown && pv.ph === 'open') setTimeout(function () { if (pv.act && pv.act.id === a.id && !pv.act.shown) send({ t: 'reveal' }); }, 700);
    }
    function btn(label, key, fn, cls) {
        /* the button gives the focus back, so a later Space or Enter (a clicker) does not press it a second time */
        return h('button.lv-ctl' + (cls ? '.' + cls : ''), { type: 'button', title: key ? label + ' (' + key + ')' : label, onclick: function (e) { this.blur(); fn(e); } }, [label, key ? h('kbd', { text: key }) : null]);
    }
    function drawBar() {
        LV.clear(bar);
        var live = pv.s === 'live', a = pv.act && pv.ph === 'open' ? pv.act : null, votes = a && (a.type === 'poll' || a.type === 'quiz'), ballot = a && a.type === 'ballot';
        var newQs = (pv.qs || []).filter(function (q) { return q.st === 'new'; }).length;
        if (!live) bar.appendChild(btn(pv.s === 'ended' ? 'Start again' : 'Start the session', '→', startSession, 'is-main'));
        if (live) {
            bar.appendChild(btn('Back', '←', function () { send({ t: 'prev' }); }));
            bar.appendChild(btn('Next', '→', function () { send({ t: 'next' }); }, 'is-main'));
            if (votes) bar.appendChild(btn(a.shown ? 'Hide results' : 'Reveal', 'R', function () { send({ t: a.shown ? 'hide' : 'reveal' }); }));
            if (a && a.type === 'cipher' && !a.done) {
                bar.appendChild(btn('Hint', 'H', function () { send({ t: 'hint' }); }));
                bar.appendChild(btn('Solve it', 'R', function () { if (confirm('Show the whole message?')) send({ t: 'reveal' }); }));
            }
            if (ballot && !a.n) bar.appendChild(btn(a.shown ? 'Open the ballot again' : 'Close and count', 'R', function () { send({ t: a.shown ? 'hide' : 'reveal' }); }));
            if (ballot && a.n) bar.appendChild(btn(allTeams[a.id] ? 'Only the winner' : 'Show all answers', 'A', toggleAll));
            if (ballot && a.pk && LV.show) bar.appendChild(btn(LV.show.isOpen() ? 'Hide the count' : 'Show the count', 'V', function () { LV.show.toggle(); drawBar(); }));
            if (a && a.type === 'poll') bar.appendChild(btn(a.live ? 'Live bars: on' : 'Live bars: off', '', function () { send({ t: 'live', on: !a.live }); }));
            if (a) bar.appendChild(btn('Close', 'Esc', function () { send({ t: 'close' }); }));
            bar.appendChild(btn(pv.board ? 'Hide ranking' : 'Ranking', 'L', function () { send({ t: 'board' }); }));
            bar.appendChild(btn('Quick poll', 'P', openQuick));
        }
        bar.appendChild(btn(pv.qr ? 'Hide QR' : 'QR', 'Q', function () { send({ t: 'qr' }); }));
        if (live) bar.appendChild(btn('End', '', endSession));
        bar.appendChild(btn('Full screen', 'F', fullscreen));
        bar.appendChild(btn('Remote view', '', function () { setMode('remote'); }));
        bar.appendChild(btn('?', '', function () { help.hidden = !help.hidden; }));
        if (newQs) bar.appendChild(h('span.lv-ctl-info', { text: LV.plural(newQs, 'new question', 'new questions') + ' to approve on the remote' }));
        var newNames = pv.names ? pv.names.nw : 0;
        if (newNames) bar.appendChild(h('span.lv-ctl-info', { text: LV.plural(newNames, 'new nickname', 'new nicknames') + ' to approve on the remote' }));
    }
    function toggleAll() {
        var a = pv && pv.act;
        if (!a || a.type !== 'ballot' || !a.n) return;
        allTeams[a.id] = !allTeams[a.id];
        draw();
    }
    function startSession() {
        if (pv.s === 'ended' && !confirm('Start this talk again? The results of the last run are deleted.')) return;
        send({ t: 'start' });
    }
    function endSession() {
        if (confirm('End the session? Phones show "the talk has ended", and the audience data is deleted 24 hours from now.')) send({ t: 'end' });
    }
    LV.startSession = function () { startSession(); };
    LV.endSession = function () { endSession(); };
    function fullscreen() {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () { /* refused */ });
    }

    /* votes arrive one by one: the bars move in place instead of the screen being redrawn */
    function updateVotes() {
        var a = pv.act;
        if (mode === 'remote') { draw(); return; }
        var rows = screen.querySelectorAll('.lv-bar');
        if (rows.length !== (a.opts || []).length) { draw(); return; }
        Array.prototype.forEach.call(rows, function (row, i) {
            var p = a.total ? Math.round(100 * a.n[i] / a.total) : 0;
            row.querySelector('.lv-bar-fill').style.width = p + '%';
            row.querySelector('.lv-bar-num').textContent = p + '%';
            row.querySelector('.lv-bar-count').textContent = '(' + a.n[i] + ')';
        });
        var c = screen.querySelector('.lv-scr-count');
        if (c) c.textContent = LV.plural(a.total, 'answer', 'answers');
    }

    /* reactions float up the projector; at most 40 at once */
    function float(e) {
        if (mode !== 'screen' || floats.childNodes.length > 40) return;
        var f = h('span.lv-float', { text: LV.EMOJI[e] || '' });
        f.style.left = (8 + Math.random() * 84).toFixed(1) + '%';
        f.style.animationDuration = (3 + Math.random() * 1.5).toFixed(2) + 's';
        f.addEventListener('animationend', function () { if (f.parentNode) f.parentNode.removeChild(f); });
        floats.appendChild(f);
    }

    /* ---------- secret ballots ---------- */
    /* bs: the ballot on screen as this page counts it: { id, k, kp (this browser's key pair, or null), ver, sm (the
       running sums), seen (first ciphertexts already queued), queue, ok, bad, fetched (the full list has arrived),
       sent (the tally of this closing was sent), asked (when the full list was last asked for) } */
    var bs = null, KEEP_KEY = 2 * 24 * 3600e3;
    function keyName(id) { return 'live-bsk:' + name + ':' + id; }
    function loadKey(id) {
        try { var o = JSON.parse(localStorage.getItem(keyName(id)) || 'null'); return o && o.sk && o.pk ? o : null; } catch (e) { return null; }
    }
    function saveKey(id, kp) { try { localStorage.setItem(keyName(id), JSON.stringify({ sk: kp.sk, pk: kp.pk, at: Date.now() })); } catch (e) { /* blocked */ } }
    /* ballot keys older than two days are deleted */
    (function () {
        try {
            for (var i = localStorage.length - 1; i >= 0; i--) {
                var k = localStorage.key(i);
                if (k && k.indexOf('live-bsk:') === 0) { var o = null; try { o = JSON.parse(localStorage.getItem(k)); } catch (e) { /* broken */ } if (!o || !(Date.now() - o.at < KEEP_KEY)) localStorage.removeItem(k); }
            }
        } catch (e) { /* blocked */ }
    })();
    function ballotAct() { return pv && pv.s === 'live' && pv.ph === 'open' && pv.act && pv.act.type === 'ballot' ? pv.act : null; }
    function ballotSync() {
        var a = ballotAct();
        if (!a || mode !== 'screen' || !LV.ballot) return;
        if (!bs || bs.id !== a.id) {
            var kp = loadKey(a.id);
            if (!a.pk && !kp) { kp = LV.ballot.keyPair(); saveKey(a.id, kp); }
            bs = { id: a.id, k: a.opts.length, kp: kp, ver: null, sm: null, seen: {}, queue: [], ok: 0, bad: 0, fetched: false, sent: false, asked: 0 };
        }
        if (!a.pk) { if (bs.kp) send({ t: 'bkey', a: a.id, pk: bs.kp.pk }); return; }
        if (!bs.kp && !a.total) {
            /* the key was made in a browser that is gone, and no ballot uses it yet: this one takes over */
            bs.kp = LV.ballot.keyPair(); saveKey(a.id, bs.kp);
            send({ t: 'bkey', a: a.id, pk: bs.kp.pk });
            return;
        }
        if (!bs.kp || bs.kp.pk !== a.pk) return;   /* the key is in another browser: ballotLine says so */
        if (!bs.ver) {
            bs.ver = LV.ballot.verifier(a.pk, bs.k, name, a.id);
            bs.sm = LV.ballot.sums(bs.k);
            fetchAll();
        }
        if (!a.shown) bs.sent = false;
        maybeCount();
    }
    function fetchAll() { bs.asked = Date.now(); bs.fetched = false; send({ t: 'bget', a: bs.id }); }
    function take(b) {
        if (!bs || !bs.ver || !b || !b.c || !b.c[0]) return;
        /* a ballot that reuses any ciphertext of one already taken is a copy: the worker refuses those, and so does this page */
        var ks = b.c.map(function (ct) { return String(ct && ct[0]); });
        if (ks.some(function (k) { return bs.seen[k]; })) return;
        ks.forEach(function (k) { bs.seen[k] = true; });
        bs.queue.push(b);
        if (bs.queue.length === 1) setTimeout(work, 0);
    }
    /* one ballot at a time (some 25 ms each), so the page stays smooth */
    function work() {
        if (!bs || !bs.queue.length) return;
        var b = bs.queue.shift(), cts = null;
        try { cts = bs.ver.check(b); } catch (e) { cts = null; }
        if (cts) { LV.ballot.addTo(bs.sm, cts); bs.ok++; } else bs.bad++;
        if (LV.show) LV.show.ballot({ id: bs.id, b: b, good: !!cts, sm: bs.sm, ok: bs.ok, bad: bs.bad });
        updateBallotLine();
        if (bs.queue.length) setTimeout(work, 0); else maybeCount();
    }
    function maybeCount() {
        var a = ballotAct();
        if (!a || !bs || bs.id !== a.id || !bs.ver || !a.shown || a.n || bs.sent || bs.queue.length) return;
        if (bs.ok + bs.bad < (a.total || 0)) { if (bs.fetched && Date.now() - bs.asked > 3000) fetchAll(); return; }
        var n = LV.ballot.decrypt(bs.sm, bs.kp.sk);
        if (n.some(function (x) { return x === null; })) { say('The count could not be decrypted with this browser’s key.'); return; }
        bs.sent = true;
        send({ t: 'tally', a: a.id, n: n, bad: bs.bad });
    }
    function ballotLine() {
        var a = ballotAct();
        if (!a || mode !== 'screen') return '';
        if (!LV.ballot) return 'This browser cannot count secret ballots.';
        if (!a.pk) return 'Making the ballot key…';
        if (!bs || !bs.kp || bs.kp.pk !== a.pk) return 'This ballot’s key was made in another browser: count it there.';
        if (a.n) return '';
        var checked = bs.ok + bs.bad;
        if (!checked && !a.total) return 'This laptop checks the proof of every ballot as it arrives.';
        return 'This laptop has checked ' + checked + ' of ' + LV.plural(a.total || 0, 'ballot', 'ballots') + ': ' +
            (bs.bad ? bs.bad + ' rejected (the proof did not check out)' : 'every proof holds') + '.';
    }
    function updateBallotLine() {
        var el = screen.querySelector('.lv-scr-ballot');
        if (el) el.textContent = ballotLine();
    }

    /* ---------- quick poll ---------- */
    function openQuick() {
        if (!pv || pv.s !== 'live') { say('Start the session first.'); return; }
        if (quickBox) { quickBox.querySelector('input').focus(); return; }
        var q = h('input.lv-in', { type: 'text', id: 'lv-quick-q', maxlength: String(LV.LIMITS.q), placeholder: 'Your question', required: true });
        var o = h('textarea.lv-in', { id: 'lv-quick-o', rows: '4', placeholder: 'Answers, one per line (empty: Yes and No)' });
        function close() { if (quickBox && quickBox.parentNode) quickBox.parentNode.removeChild(quickBox); quickBox = null; }
        quickBox = h('div.lv-dialog', { role: 'dialog', 'aria-label': 'Quick poll' }, [h('form.lv-form.lv-dialog-box', { onsubmit: function (e) {
            e.preventDefault();
            var opts = o.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
            if (opts.length === 1 || opts.length > LV.LIMITS.maxOpts) { say('Give 2 to ' + LV.LIMITS.maxOpts + ' answers, or none for Yes and No.'); return; }
            if (send({ t: 'quick', q: q.value, opts: opts })) close();
        }, onkeydown: function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } } }, [
            h('h2', { text: 'Quick poll' }),
            h('label', { for: 'lv-quick-q', text: 'Question' }), q,
            h('label', { for: 'lv-quick-o', text: 'Answers' }), o,
            h('div.lv-form-row', {}, [h('button.lv-btn', { type: 'submit', text: 'Ask now' }), h('button.lv-btn.is-quiet', { type: 'button', text: 'Cancel', onclick: close })])
        ])]);
        (mode === 'remote' ? remoteBox : stage).appendChild(quickBox);
        q.focus();
    }

    /* ---------- keys ---------- */
    document.addEventListener('keydown', function (e) {
        if (mode !== 'screen' || !pv || e.ctrlKey || e.metaKey || e.altKey) return;
        var t = e.target && e.target.tagName;
        if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
        if (t === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;   // the button itself handles these
        var k = e.key, live = pv.s === 'live', did = true;
        if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { if (live) send({ t: 'next' }); else if (k !== ' ') startSession(); }
        else if (k === 'ArrowLeft' || k === 'PageUp') { if (live) send({ t: 'prev' }); }
        else if ((k === 'r' || k === 'R') && pv.act && pv.act.type === 'cipher') { if (!pv.act.done && confirm('Show the whole message?')) send({ t: 'reveal' }); }
        else if (k === 'r' || k === 'R') send({ t: e.shiftKey ? 'hide' : 'reveal' });
        else if ((k === 'h' || k === 'H') && pv.act && pv.act.type === 'cipher') send({ t: 'hint' });
        else if (k === 'q' || k === 'Q') send({ t: 'qr' });
        else if (k === 'a' || k === 'A') toggleAll();
        else if ((k === 'v' || k === 'V') && LV.show) { LV.show.toggle(); drawBar(); }
        else if (k === 'Escape' && LV.show && LV.show.isOpen()) { LV.show.toggle(); drawBar(); }
        else if (k === 'l' || k === 'L') send({ t: 'board' });
        else if (k === 'Escape') { if (!help.hidden) help.hidden = true; else if (pv.qr) send({ t: 'qr', on: false }); else if (pv.board) send({ t: 'board', on: false }); else if (live) send({ t: 'close' }); }
        else if (k === 'p' || k === 'P') openQuick();
        else if (k === 'f' || k === 'F') fullscreen();
        else if (k === '?') help.hidden = !help.hidden;
        else did = false;
        if (did) e.preventDefault();
    });
    /* the controls fade out while the mouse rests, so the projector shows only the content */
    var idle = 0;
    function wake() { root.classList.remove('is-idle'); clearTimeout(idle); idle = setTimeout(function () { if (!quickBox) root.classList.add('is-idle'); }, 3000); }
    ['mousemove', 'mousedown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, wake, { passive: true }); });

    var toastTimer = 0;
    function say(t) {
        if (!toast) return;
        toast.textContent = t;
        toast.classList.add('is-on');
        (mode === 'remote' ? remoteBox : stage).appendChild(toast);
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 3500);
    }
    LV.say = say;

    /* ---------- what the worker says ---------- */
    var ERR = { counted: 'This ballot is counted: it cannot be opened again.', bkey: 'This ballot already has a key from another browser.', notlive: 'Start the session first.', noplan: 'There is no saved plan for this code.', toomany: 'That is the most quick polls for one talk.', bad: 'That did not work.' };
    function message(m) {
        if (m.t === 'pstate') { fixTime(m); pv = m; setLink(m.join || ''); draw(); return; }
        if (!pv) return;
        if (m.t === 'votes' && pv.act && pv.act.id === m.a) { pv.act.n = m.n; pv.act.total = m.total; updateVotes(); }
        else if (m.t === 'bal' && pv.act && pv.act.id === m.a) {
            pv.act.total = m.total;
            take(m.b);
            if (mode === 'remote') draw();
            else { var c = screen.querySelector('.lv-scr-count'); if (c) c.textContent = LV.plural(m.total, 'secret ballot', 'secret ballots') + '  ·  encrypted on each phone, only the total is decrypted'; updateBallotLine(); }
        } else if (m.t === 'lean' && pv.act && pv.act.id === m.a) {
            pv.act.lean = m.lean; pv.act.active = m.active; pv.act.need = m.need; draw();
        } else if (m.t === 'bals' && bs && bs.id === m.a) {
            (m.list || []).forEach(take);
            if (m.last) { bs.fetched = true; if (!bs.queue.length) maybeCount(); }
        }
        else if (m.t === 'n') { pv.n = m.n; if (mode === 'remote' || !(pv.ph === 'open' && pv.act)) draw(); else { cornerN.textContent = LV.plural(m.n, 'person', 'people'); drawBar(); } }
        else if (m.t === 'q') { pv.qs.push(m.q); if (mode === 'remote') draw(); else drawBar(); }
        else if (m.t === 'qup') { pv.qs.forEach(function (q) { if (q.id === m.q) q.up = m.up; }); if (mode === 'remote' || (pv.act && pv.act.type === 'questions')) draw(); }
        else if (m.t === 'react') float(m.e);
        else if (m.t === 'err') say(m.x || ERR[m.e] || 'That did not work.');
    }
    function status(s) {
        root.setAttribute('data-conn', s);
        if (s === 'key') { LV.setKey(''); LV.keyForm(app, 'That key was not accepted.', function () { location.reload(); }); }
        else if (s === 'retry') say('Connection lost. Reconnecting…');
        else if (s === 'stopped') say('Could not connect. Reload the page to try again.');
        else if (s === 'none') say('No such talk.');
    }
})(window.LV);
