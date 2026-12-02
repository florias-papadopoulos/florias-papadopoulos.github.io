/* Drawing the views the worker sends (tools/workers/live/src/session.js: audienceView and presenterView): the phone's
   main card (LV.phoneMain), the question list (LV.qItems), the ranking (LV.boardList) and the projector's screen
   (LV.screen). The presenter page draws its previews with the same functions, so what it shows is what people see. */
(function (LV) {
    'use strict';
    var h = LV.h;

    /* ---------- a ticking clock for quiz timers (one interval for all; cleared when a view is redrawn) ---------- */
    var ticks = [], tickTimer = 0;
    LV.tick = function (fn) {
        ticks.push(fn);
        fn();
        if (!tickTimer) tickTimer = setInterval(function () { ticks.forEach(function (f) { f(); }); }, 200);
    };
    LV.stopTicks = function () { ticks = []; clearInterval(tickTimer); tickTimer = 0; };

    function pct(n, total) { return total ? Math.round(100 * n / total) : 0; }
    function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
    LV.plural = plural;

    /* a quiz timer: a bar that runs out and the seconds left; at 0 it calls done() once */
    function timer(left, secs, done, big) {
        var end = Date.now() + (left || 0), fill = h('span.lv-timer-fill'), num = h('span.lv-timer-num');
        var el = h('div.lv-timer' + (big ? '.is-big' : ''), { role: 'timer' }, [h('span.lv-timer-track', {}, [fill]), num]);
        var fired = false;
        LV.tick(function () {
            var ms = Math.max(0, end - Date.now());
            fill.style.width = (100 * ms / (secs * 1000)).toFixed(2) + '%';
            num.textContent = Math.ceil(ms / 1000) + ' s';
            el.classList.toggle('is-low', ms < 5000);
            if (!ms && !fired) { fired = true; el.classList.add('is-up'); num.textContent = 'Time is up'; if (done) done(); }
        });
        return el;
    }
    LV.timer = timer;

    /* answers as rows with a bar each: [letter] text ... 42% (12) */
    LV.bars = function (opts, n, total, correct, mine, big) {
        return h('ol.lv-bars' + (big ? '.is-big' : ''), {}, opts.map(function (o, i) {
            var right = correct && correct.indexOf(i) >= 0, p = pct(n ? n[i] : 0, total);
            var cls = 'li.lv-bar' + (right ? '.is-right' : correct ? '.is-wrong' : '') + (mine === i ? '.is-mine' : '');
            return h(cls, {}, [
                h('span.lv-bar-head', {}, [
                    h('span.lv-letter', { text: LV.LETTERS[i] }),
                    h('span.lv-bar-text', { text: o }),
                    right ? h('span.lv-check', { text: '✓', 'aria-label': 'correct' }) : null,
                    h('span.lv-bar-num', { text: p + '%' }),
                    h('span.lv-bar-count', { text: '(' + (n ? n[i] : 0) + ')' })
                ]),
                h('span.lv-bar-track', {}, [h('span.lv-bar-fill', { style: 'width:' + p + '%' })])
            ]);
        }));
    };

    /* the leaders of a counted secret ballot (every answer with the most votes, so a tie names them all) */
    LV.ballotWin = function (a) {
        var n = a.n || [], max = Math.max.apply(null, n.concat([0])), top = [];
        if (max) n.forEach(function (x, i) { if (x === max) top.push(i); });
        return { top: top };
    };
    /* bars of a counted ballot with the leaders highlighted; unless all is true, only the leaders show their bar,
       share and votes (the projector shows the others on a key, A) */
    function ballotBars(a, mine, big, all) {
        var el = LV.bars(a.opts, a.n, a.counted, null, mine, big), top = LV.ballotWin(a).top;
        if (big && a.opts.length > 6) el.classList.add('is-many');   // a long ballot: two columns on the projector
        Array.prototype.forEach.call(el.children, function (li, i) {
            if (top.indexOf(i) >= 0) li.classList.add('is-top');
            else if (!all) li.classList.add('is-veiled');
        });
        return el;
    }
    LV.ballotBars = ballotBars;
    function votedLine(a) { return plural(a.counted, 'person', 'people') + ' voted' + (a.bad ? ', ' + plural(a.bad, 'ballot', 'ballots') + ' rejected (the proof did not check out)' : ''); }

    /* the ranking: 1. Milo 1840 */
    LV.boardList = function (top, meRank, big) {
        if (!top || !top.length) return h('p.lv-sub', { text: 'No points yet.' });
        return h('ol.lv-board' + (big ? '.is-big' : ''), {}, top.map(function (e, i) {
            return h('li' + (meRank === i + 1 ? '.is-me' : ''), {}, [
                h('span.lv-rank', { text: String(i + 1) }), h('span.lv-name', { text: e.n }), h('span.lv-pts', { text: String(e.p) })
            ]);
        }));
    };

    /* the audience questions: text, upvotes; on.up(id) when one is tapped */
    LV.qItems = function (qs, on, big) {
        on = on || {};
        return h('ol.lv-qs' + (big ? '.is-big' : ''), {}, qs.map(function (q) {
            var up = on.up && !q.mine && q.st === 'shown' ? h('button.lv-up' + (q.v ? '.is-on' : ''), { type: 'button', disabled: q.v || on.preview,
                'aria-label': 'Upvote', onclick: function () { on.up(q.id); } }, [h('span', { text: '▲' }), ' ' + q.up]) :
                h('span.lv-up.is-static', {}, [h('span', { text: '▲' }), ' ' + q.up]);
            return h('li.lv-qi' + (q.st === 'new' ? '.is-new' : '') + (q.big ? '.is-big' : ''), { 'data-q': q.id }, [
                h('span.lv-qtext', { text: q.x }), up,
                q.st === 'new' ? h('span.lv-qwait', { text: 'Waiting for the speaker' }) : null
            ]);
        }));
    };

    /* ---------- the phone ---------- */
    /* v: the audience view; on: { vote(c), up(id), preview } */
    LV.phoneMain = function (v, on) {
        on = on || {};
        var kicker = v.test ? 'Rehearsal' : 'Live talk';
        if (v.s === 'none') return h('section.lv-card', {}, [
            h('p.lv-msg', { text: 'There is no talk with this code.' }),
            h('p.lv-sub', { text: 'Check the link, or scan the code from the slides again.' })]);
        if (v.s === 'waiting') return h('section.lv-card', {}, [
            h('p.lv-kicker', { text: kicker }), h('h1.lv-title', { text: v.title }),
            h('p.lv-msg', { text: 'This talk hasn’t started yet.' }),
            h('p.lv-sub', { text: 'Keep this page open: it joins by itself when the talk starts.' })]);
        if (v.s === 'ended') return h('section.lv-card', {}, [
            h('p.lv-kicker', { text: kicker }), h('h1.lv-title', { text: v.title }),
            h('p.lv-msg', { text: 'The talk has ended. Thank you for taking part!' }),
            v.me && v.me.rank ? h('p.lv-sub', { text: 'You came ' + ordinal(v.me.rank) + ' of ' + v.me.of + ' in the quiz, with ' + plural(v.me.p, 'point', 'points') + '.' }) : null,
            v.top ? LV.boardList(v.top, v.me && v.me.rank) : null]);
        var a = v.act;
        if (!a) return h('section.lv-card', {}, [
            h('p.lv-kicker', { text: kicker }), h('h1.lv-title', { text: v.title }),
            h('p.lv-msg', { text: 'The next question is coming.' }),
            h('p.lv-sub', { text: 'Stay on this page: it changes by itself.' })]);
        var kids = [h('p.lv-kicker', { text: LV.TYPE_NAMES[a.type] }), h('h2.lv-q', { text: a.q })];
        if (a.type === 'poll' || a.type === 'quiz') {
            var voted = a.mine !== undefined, timeUp = a.type === 'quiz' && a.left === 0;
            var closed = a.shown || voted || timeUp;
            if (a.type === 'quiz' && !a.shown) kids.push(timer(a.left, a.secs, on.timeUp));
            if (a.n && (a.shown || voted)) kids.push(LV.bars(a.opts, a.n, a.total, a.shown ? a.correct : null, a.mine));
            else kids.push(h('ol.lv-opts', {}, a.opts.map(function (o, i) {
                var right = a.shown && a.correct && a.correct.indexOf(i) >= 0;
                return h('li', {}, [h('button.lv-opt' + (a.mine === i ? '.is-mine' : '') + (right ? '.is-right' : ''), {
                    type: 'button', disabled: closed, 'aria-pressed': a.mine === i ? 'true' : null,
                    onclick: function () { if (on.vote) on.vote(i); }
                }, [h('span.lv-letter', { text: LV.LETTERS[i] }), h('span.lv-otext', { text: o }), right ? h('span.lv-check', { text: '✓' }) : null])]);
            })));
            var note;
            if (a.type === 'quiz' && a.shown) note = !voted ? 'You did not answer this one.' : a.ok ? 'Right! +' + a.pts + ' points' : 'Not this time.';
            else if (voted) note = a.type === 'quiz' ? 'Answer locked in. Wait for the result.' : 'Thanks, your vote is in.';
            else if (a.shown || timeUp) note = a.type === 'quiz' ? 'Time is up.' : 'Voting is closed.';
            else note = a.type === 'quiz' ? 'Faster right answers get more points.' : 'Tap an answer.';
            kids.push(h('p.lv-note' + (a.type === 'quiz' && a.shown ? (a.ok ? '.is-right' : '.is-wrong') : ''), { text: note, role: 'status' }));
            if (a.type === 'quiz' && v.me) kids.push(playing(v.me));
        } else if (a.type === 'ballot') {
            kids = kids.concat(ballotPhone(a, on));
        } else if (a.type === 'cipher') {
            kids = kids.concat(cipherPhone(a, on));
            if (v.me && v.me.p) kids.push(playing(v.me));
        } else if (a.type === 'questions') {
            kids.push(h('p.lv-sub', { text: 'Write your question below. The speaker picks which ones go on the screen; tap ▲ on the ones you want answered.' }));
        } else if (a.type === 'reactions') {
            kids.push(h('p.lv-sub', { text: 'Tap a face below: it floats across the screen.' }));
        } else if (a.type === 'leaderboard') {
            kids.push(LV.boardList(v.top, v.me && v.me.rank));
            if (v.me && v.me.rank > 10) kids.push(h('p.lv-sub', { text: 'You: ' + ordinal(v.me.rank) + ' of ' + v.me.of + ', ' + plural(v.me.p, 'point', 'points') + '.' }));
            else if (v.me && !v.me.rank) kids.push(h('p.lv-sub', { text: 'Answer the quiz questions to get on the ranking.' }));
        }
        return h('section.lv-card.lv-act', { 'data-type': a.type }, kids);
    };
    /* a secret ballot on the phone. a.my (the answer) is known only to this phone: the audience page keeps it in
       sessionStorage and adds it before drawing */
    function ballotPhone(a, on) {
        var kids = [];
        if (a.shown && a.n) {
            kids.push(ballotBars(a, a.my));
            kids.push(h('p.lv-note', { text: votedLine(a) + '.' }));
        } else {
            /* a tap only selects (on.choice: this phone's pick, kept by the audience page); "Submit my vote" sends it */
            var busy = !a.pk || a.cast || a.pending || a.shown, pick = a.my !== undefined ? a.my : on.choice;
            kids.push(h('ol.lv-opts', {}, a.opts.map(function (o, i) {
                return h('li', {}, [h('button.lv-opt' + (pick === i ? '.is-mine' : ''), {
                    type: 'button', disabled: busy, 'aria-pressed': pick === i ? 'true' : 'false',
                    onclick: function () { if (on.choose) on.choose(i); else if (on.vote) on.vote(i); }
                }, [h('span.lv-letter', { text: LV.LETTERS[i] }), h('span.lv-otext', { text: o })])]);
            })));
            if (!a.cast && !a.pending && !a.shown && a.pk && on.choose) kids.push(h('button.lv-btn.lv-submit', {
                type: 'button', disabled: pick === undefined, onclick: function () { if (pick !== undefined && on.vote) on.vote(pick); }
            }, [pick === undefined ? 'Pick an answer first' : 'Submit my vote: ' + LV.LETTERS[pick]]));
            var note = a.shown ? 'Voting is closed. The speaker’s laptop is counting.' :
                a.pending ? 'Encrypting your vote…' :
                a.cast ? 'Your secret vote is in.' :
                !a.pk ? 'Waiting for the speaker’s laptop to make the ballot key…' :
                pick === undefined ? 'Tap an answer, then submit. You can change your pick until you submit.' :
                'You can still change your pick. Your phone encrypts it when you submit.';
            kids.push(h('p.lv-note', { role: 'status', text: note }));
            kids.push(h('p.lv-sub', { text: plural(a.total || 0, 'ballot', 'ballots') + ' in so far.' }));
        }
        if (a.cast && on.story && on.story(a, true)) kids.push(h('button.lv-btn.lv-story-btn', { type: 'button', text: 'What happened to my vote?', onclick: function () { on.story(a); } }));
        kids.push(h('details.lv-how', {}, [h('summary', { text: 'How is it secret?' }),
            h('p', { text: 'Your phone locks your vote with the speaker’s public key before it leaves. The server only stores locked ballots and cannot open them.' }),
            h('p', { text: 'Locked ballots can be added up while still locked. The speaker’s laptop unlocks only the sum, so it learns how many votes each answer got, not who voted what.' }),
            h('p', { text: 'Each ballot carries a zero knowledge proof that it holds exactly one vote for one answer, so nobody can sneak in five votes. The laptop checks every proof.' })]));
        return kids;
    }
    /* ---------- the shared cipher ---------- */
    /* the message as tiles, word by word: each cipher letter with what goes under it (locked: the plain letter;
       otherwise this phone's own guess, or the crowd's on the projector). o: { lock, mine, lean, sel, pick(x), big } */
    var ENGLISH = 'ETAOINSHRDLUCMFWYPGBVKXJQZ';
    LV.cipherText = function (ct, o) {
        var lock = o.lock || {}, mine = o.mine || {}, lean = o.lean || {};
        var words = ct.split(' ');
        return h('div.lv-ct' + (o.big ? '.is-big' : ''), { 'aria-label': 'The secret message' }, words.map(function (w) {
            return h('span.lv-ct-word', {}, Array.from(w).map(function (c) {
                if (c < 'A' || c > 'Z') return h('span.lv-ct-tile.is-mark', {}, [h('span.lv-ct-c', { text: c }), h('span.lv-ct-p', { text: c })]);
                var p = lock[c] || '', g = !p && mine[c] ? mine[c] : '', l = !p && !g && lean[c] ? lean[c] : null;
                var cls = 'span.lv-ct-tile' + (p ? '.is-locked' : g ? '.is-guess' : l ? '.is-lean' : '') + (o.sel === c ? '.is-sel' : '');
                var kids = [h('span.lv-ct-c', { text: c }), h('span.lv-ct-p', { text: p || g || (l ? l[0] : '') })];
                if (o.pick && !p) return h('button' + cls.slice(4), { type: 'button', 'aria-label': 'Cipher letter ' + c, onclick: function () { o.pick(c); } }, kids);
                return h(cls, {}, kids);
            }));
        }));
    };
    /* how often each cipher letter occurs, most frequent first, next to English's order */
    LV.cipherFreq = function (ct, lock) {
        var n = {}, max = 0;
        Array.from(ct).forEach(function (c) { if (c >= 'A' && c <= 'Z') { n[c] = (n[c] || 0) + 1; if (n[c] > max) max = n[c]; } });
        var ks = Object.keys(n).sort(function (x, y) { return n[y] - n[x] || (x < y ? -1 : 1); });
        return h('div.lv-freq', {}, [
            h('ol.lv-freq-bars', { 'aria-label': 'How often each letter appears' }, ks.map(function (c) {
                return h('li' + (lock && lock[c] ? '.is-locked' : ''), {}, [h('span.lv-freq-bar', { style: 'height:' + Math.round(100 * n[c] / max) + '%' }), h('span.lv-freq-c', { text: c })]);
            })),
            h('p.lv-sub', { text: 'In English the most common letters are ' + ENGLISH.slice(0, 6).split('').join(' ') + ', then ' + ENGLISH.slice(6, 12).split('').join(' ') + '.' })
        ]);
    };
    function cipherPhone(a, on) {
        var kids = [];
        if (a.done) {
            kids.push(h('p.lv-note.is-right', { text: 'Solved together!' }));
            kids.push(h('p.lv-ct-plain', { text: a.pt }));
            return kids;
        }
        kids.push(LV.cipherText(a.ct, { lock: a.lock, mine: a.mine, sel: on.sel, pick: on.preview ? null : on.pick }));
        if (on.sel && !(a.lock || {})[on.sel]) {
            var cur = (a.mine || {})[on.sel] || '';
            kids.push(h('div.lv-pick', { role: 'group', 'aria-label': 'What is ' + on.sel + '?' }, [
                h('p.lv-flabel', { text: 'What could ' + on.sel + ' stand for?' }),
                h('div.lv-pick-keys', {}, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(function (y) {
                    return h('button.lv-key' + (cur === y ? '.is-on' : ''), { type: 'button', text: y, onclick: function () { if (on.guess) on.guess(on.sel, y); } });
                }).concat([h('button.lv-key.is-wide', { type: 'button', text: 'Clear', onclick: function () { if (on.guess) on.guess(on.sel, ''); } })]))
            ]));
        } else kids.push(h('p.lv-note', { text: 'Capitals are the secret message, small letters your guesses. Tap a capital and guess what it stands for: when enough people agree on the right one, it locks for everyone.' }));
        kids.push(LV.cipherFreq(a.ct, a.lock));
        return kids;
    }

    function playing(me) {
        var who = me.n || me.guest;
        return h('p.lv-playing', { text: 'Playing as ' + who + (me.p !== undefined ? ', ' + plural(me.p, 'point', 'points') : '') + (me.rank ? ', ' + ordinal(me.rank) + ' of ' + me.of : '') });
    }
    function ordinal(n) {
        var s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
        return n + s;
    }
    LV.ordinal = ordinal;

    /* ---------- the projector ---------- */
    /* pv: the presenter view; o: { link: the audience link (with the join secret), qr: element for the big code, timeUp() } */
    LV.screen = function (pv, o) {
        o = o || {};
        if (pv.s === 'none') return h('div.lv-scr.lv-scr-center', {}, [
            h('p.lv-scr-msg', { text: 'No talk is planned with the code “' + pv.code + '”.' }),
            h('p.lv-scr-sub', { text: 'Create it on the presenter page first.' })]);
        var a = pv.act && pv.ph === 'open' ? pv.act : null;
        if (pv.board && pv.s === 'live') return board(pv);
        if (pv.s === 'ended') return h('div.lv-scr.lv-scr-center', {}, [
            h('p.lv-scr-kicker', { text: pv.title }), h('h1.lv-scr-title', { text: 'Thank you!' }),
            pv.top && pv.top.length ? h('div.lv-scr-podium', {}, [h('p.lv-scr-sub', { text: 'Quiz ranking' }), LV.boardList(pv.top.slice(0, 3), 0, true)]) : null]);
        if (!a) return lobby(pv, o);
        var kicker = a.type === 'leaderboard' ? pv.title : LV.TYPE_NAMES[a.type] + (pv.acts.length ? '  ·  ' + (pv.cur + 1) + ' of ' + pv.acts.length : '');
        var kids = [h('p.lv-scr-kicker', { text: kicker }),
            h('h1.lv-scr-q', { text: a.q })];
        if (a.type === 'poll' || a.type === 'quiz') {
            var show = a.shown || (a.type === 'poll' && a.live);
            if (a.type === 'quiz' && !a.shown) kids.push(timer(a.left, a.secs, o.timeUp, true));
            if (show) kids.push(LV.bars(a.opts, a.n, a.total, a.shown && a.correct ? a.correct : null, undefined, true));
            else kids.push(h('ol.lv-scr-opts', {}, a.opts.map(function (t, i) {
                return h('li', {}, [h('span.lv-letter', { text: LV.LETTERS[i] }), h('span', { text: t })]);
            })));
            kids.push(h('p.lv-scr-count', { text: plural(a.total || 0, 'answer', 'answers') + (show || a.shown ? '' : '  ·  results after the reveal') }));
        } else if (a.type === 'ballot') {
            if (a.n) {
                kids.push(h('p.lv-scr-win', { text: votedLine(a) }));
                kids.push(ballotBars(a, undefined, true, o.all));
                kids.push(h('p.lv-scr-count', { text: 'Only the totals were decrypted' }));
            } else {
                kids.push(h('ol.lv-scr-opts' + (a.opts.length > 6 ? '.is-many' : ''), {}, a.opts.map(function (t, i) {
                    return h('li', {}, [h('span.lv-letter', { text: LV.LETTERS[i] }), h('span', { text: t })]);
                })));
                kids.push(h('p.lv-scr-count', { text: plural(a.total || 0, 'secret ballot', 'secret ballots') + (a.shown ? '  ·  counting…' : '  ·  encrypted on each phone, only the total is decrypted') }));
            }
            if (o.ballot) kids.push(h('p.lv-scr-sub.lv-scr-ballot', { text: o.ballot }));
        } else if (a.type === 'cipher') {
            if (a.done) {
                kids.push(h('p.lv-scr-solved', { text: 'Solved together!' }));
                kids.push(h('p.lv-scr-plain', { text: a.pt }));
            } else {
                kids.push(LV.cipherText(a.ct || '', { lock: a.lock, lean: a.lean, big: true }));
                var nl = Object.keys(a.lock || {}).length, all = new Set((a.ct || '').replace(/[^A-Z]/g, '').split('')).size;
                kids.push(h('p.lv-scr-count', { text: nl + ' of ' + all + ' letters cracked  ·  ' + LV.plural(a.active || 0, 'person', 'people') + ' guessing  ·  a letter locks when ' + (a.need || 2) + ' agree on the right one' }));
            }
        } else if (a.type === 'questions') {
            var shown = (pv.qs || []).filter(function (q) { return q.st === 'shown'; }).sort(function (x, y) { return y.up - x.up || x.id - y.id; });
            var big = shown.filter(function (q) { return q.big; })[0];
            if (big) kids.push(h('blockquote.lv-scr-big', {}, [h('p', { text: big.x }), h('span.lv-up.is-static', {}, [h('span', { text: '▲' }), ' ' + big.up])]));
            if (shown.length) kids.push(LV.qItems(shown.filter(function (q) { return !q.big; }).slice(0, big ? 4 : 7), {}, true));
            else kids.push(h('p.lv-scr-sub', { text: 'Send your questions from your phone.' }));
        } else if (a.type === 'reactions') {
            kids.push(h('p.lv-scr-emoji', { 'aria-hidden': 'true', text: LV.EMOJI.join('  ') }));
            kids.push(h('p.lv-scr-sub', { text: 'Tap a face on your phone.' }));
        } else if (a.type === 'leaderboard') {
            kids.push(LV.boardList(pv.top, 0, true));
        }
        return h('div.lv-scr', { 'data-type': a.type }, kids);
    };
    function lobby(pv, o) {
        var waiting = pv.s === 'waiting', past = pv.s === 'live' && pv.cur >= pv.acts.length;
        return h('div.lv-scr.lv-scr-lobby', {}, [
            h('div.lv-scr-lobby-text', {}, [
                h('p.lv-scr-kicker', { text: pv.test ? 'Rehearsal' : waiting ? 'Starting soon' : past ? 'That was the last question' : 'Join in' }),
                h('h1.lv-scr-title', { text: pv.title }),
                h('p.lv-scr-sub', { text: 'Scan the code with your phone camera, or open' }),
                h('p.lv-scr-link', {}, linkParts(o.link)),
                h('p.lv-scr-joined', { text: plural(pv.n || 0, 'person', 'people') + ' connected' })
            ]),
            o.qr || null
        ]);
    }
    /* a long link breaks before the "#", never inside the code or the join secret */
    function linkParts(link) {
        var t = (link || '').replace(/^https?:\/\//, ''), i = t.indexOf('#');
        return i < 0 ? [t] : [t.slice(0, i), h('wbr'), t.slice(i)];
    }
    LV.linkParts = linkParts;
    function board(pv) {
        return h('div.lv-scr', { 'data-type': 'leaderboard' }, [h('p.lv-scr-kicker', { text: pv.title }), h('h1.lv-scr-q', { text: 'Quiz ranking' }), LV.boardList(pv.top, 0, true)]);
    }
})(window.LV);
