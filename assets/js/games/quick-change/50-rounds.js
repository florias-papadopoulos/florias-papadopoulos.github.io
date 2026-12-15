
    /* ---------- the rules: one change after the other ---------- */
    function nextEra() {                                   /* a shuffled run through all twelve, then a new shuffle */
        if (!order.length) {
            order = shuffled([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
            if (order[order.length - 1] === lastEra) order.unshift(order.pop());
        }
        lastEra = order.pop();
        return ERAS[lastEra];
    }
    function pickTime(r) {                                 /* seconds to pick in change r: quickly less, then slowly less */
        var t = L.time - L.shrink * (r - 1);
        if (t >= L.min) return t;
        return Math.max(L.floor, L.min - L.late * (r - 1 - (L.time - L.min) / L.shrink));
    }
    /* the next change is announced: the sign and the curtain's light turn to its era, the pet is back at its mirror
       with nothing on. build: draw the sheets now (false at the very start, when fit() draws them) */
    function prepare(build) {
        round++;
        era = nextEra();
        outfit.head = outfit.body = outfit.extra = null;
        pop.head = pop.body = pop.extra = 0;
        clean = true; prepared = true;
        cards.length = 0; focus = -1;
        twist.flip = 0; twist.mix = false; twist.roll = false;
        total = pickTime(round); left = total;
        if (build) { buildCurtain(era); buildFront(era); }
    }
    /* the decoys of one slot: pieces of other eras, more often of a near colour on the harder levels */
    function decoys(slot, n, out) {
        var pool = [], i, sum, r;
        for (i = 0; i < ERAS.length; i++) {
            if (ERAS[i] === era) continue;
            var near = era.near.indexOf(ERAS[i].id) >= 0, w = near ? L.near : 1;
            if (w > 0) pool.push({ e: ERAS[i], w: w });
        }
        while (n-- > 0 && pool.length) {
            for (sum = 0, i = 0; i < pool.length; i++) sum += pool[i].w;
            r = Math.random() * sum;
            for (i = 0; i < pool.length - 1 && r >= pool[i].w; i++) r -= pool[i].w;
            out.push({ p: BYERA[pool[i].e.id][slot], right: false });
            pool.splice(i, 1);
        }
    }
    function deal() {                                      /* the rack for this change */
        var n = Math.min(L.max, L.cards + Math.floor((round - 1) / L.grow)), list = [], per = [0, 0, 0], i, first = rnd(3), fresh = '';
        for (i = 0; i < n - 3; i++) per[(first + i) % 3]++;
        for (i = 0; i < 3; i++) { list.push({ p: BYERA[era.id][SLOTS[i]], right: true }); decoys(SLOTS[i], per[i], list); }
        list = shuffled(list);
        cards.length = 0;
        for (i = 0; i < list.length; i++) {
            cards.push({ p: list[i].p, right: list[i].right, slot: i, key: i, x: 0, y: 0, hx: 0, hy: 0, st: 0, up: true, flip: 1, shake: 0, fly: 0, deal: -i * 0.022 });
        }
        /* the twists, each announced the first time it comes (with a little more time) */
        twist.flip = round >= L.flip ? (round >= L.flip + 6 ? 2 : 1) : 0;
        twist.roll = round >= L.roll && (round - L.roll) % 2 === 0;
        twist.mix = round >= L.mix && !twist.roll && (round >= L.roll || (round - L.mix) % 2 === 0);
        if (twist.flip) {
            var down = shuffled(cards).slice(0, twist.flip);
            for (i = 0; i < down.length; i++) { down[i].up = false; down[i].flip = 0; }
            if (!seen.flip) { seen.flip = true; fresh = 'New: a card is face down. ' + (api.touch ? 'Tap' : 'Pick') + ' it to turn it over.'; }
        }
        if (twist.mix && !seen.mix) { seen.mix = true; fresh = 'New: the cards change places half way.'; }
        if (twist.roll && !seen.roll) { seen.roll = true; fresh = 'New: the rack rolls sideways.'; }
        if (fresh) { say(fresh, 4.5); total += 1.5; }
        left = total;
        mixed = false; rollOff = 0; rackFade = 1;
        for (i = 0; i < bits.length; i++) bits[i].on = false;   /* no confetti left on the closed curtain */
        layoutCards(true);
        rollV = cw * Math.min(0.75, 0.3 + (round - L.roll) * 0.03);
        state = 'deal'; clock = 0; prepared = false;
        if (kbd) focus = firstCard();
    }
    function pick(i) {
        var c = cards[i];
        if (state !== 'pick' || !c || c.st !== 0) return;
        focus = i;
        if (!c.up) { c.up = true; c.flip = 0; api.sfx('tap'); return; }
        if (c.right) {
            c.st = 1; c.fly = 0;
            outfit[c.p.slot] = c.p; pop[c.p.slot] = 1;
            if (outfit.head && outfit.body && outfit.extra) { api.sfx('point'); finish(true); }
            else { api.sfx('pop'); if (kbd) moveFocus(1, 0); }
        } else {
            c.st = 3; c.shake = 0.35; clean = false;
            left -= L.miss; missT = 0.4;
            api.sfx('hit');
            word('-' + L.miss + ' s', clamp(shownX(c) + cw / 2, 40, W - 40), c.y + 4, '#ff8a8a', wide ? 18 : 15, 0.9);
            if (kbd) moveFocus(1, 0);
        }
    }
    /* the change is over: in time (ok) or not. The curtain opens either way */
    function finish(ok) {
        var i, s;
        state = 'show'; showT = 0; showOk = ok; ended = false;
        shown = era; buildBack(shown);
        wornBad = !ok;
        if (ok) {
            made++;
            if (clean) { streak++; if (streak > bestStreak) bestStreak = streak; } else streak = 0;
            gainedMult = clean ? Math.min(MAXMULT, streak) : 1;
            gained = (BASE + Math.round(BONUS * clamp(left / total, 0, 1))) * gainedMult;
            score += gained;
            api.score(score);
            api.cat('happy');
        } else {
            /* too late: whatever hangs nearest is thrown on, wrong era and all */
            var missing = SLOTS.filter(function (k) { return !outfit[k]; }), any = false;
            for (i = 0; i < missing.length; i++) {
                s = missing[i];
                var pool = cards.filter(function (c) { return !c.right && c.p.slot === s; });
                if (pool.length && (Math.random() < 0.65 || (!any && i === missing.length - 1))) { outfit[s] = pool[rnd(pool.length)].p; pop[s] = 1; any = true; }
            }
            lives--; streak = 0; lifeT = 1.4; left = 0;
            api.sfx('hit');
            api.cat('sad');
        }
        worn.head = outfit.head; worn.body = outfit.body; worn.extra = outfit.extra;
    }
    function arrive() {                                    /* the pet has reached the middle of the stage */
        var x = wide ? W / 2 - 150 * stageS : W * 0.27, y = wide ? feetY - 72 * stageS : valH + 16, big = wide ? 30 : 21, n = 0, k;   /* beside the pet */
        if (showOk) {
            confetti(shown);
            word('+' + gained, x, y, '#ffffff', big, 1.2);
            if (gainedMult > 1) word('Streak x' + gainedMult, x, y + big * 1.1, '#ffd24a', big * 0.68, 1.2);
            api.sfx('win');
        } else {
            for (k = 0; k < 3; k++) if (worn[SLOTS[k]] && worn[SLOTS[k]].era === shown.id) n++;
            var wrong = !!((worn.head && worn.head.era !== shown.id) || (worn.body && worn.body.era !== shown.id) || (worn.extra && worn.extra.era !== shown.id));
            word(wrong ? (n ? 'Mixed up eras!' : 'Wrong era!') : n ? 'Half dressed!' : 'Nothing on!', x, y, '#ffffff', big * 0.85, 1.3);
            word('Ha ha!', W * 0.2, stageH - crowdH - 12, '#ffe9a8', big * 0.55, 1); word('Oops!', W * 0.8, stageH - crowdH - 16, '#ffe9a8', big * 0.55, 1.1);
            api.sfx('lose');
        }
    }
    function updateShow(dt) {
        var before = showT, k;
        showT += dt;
        if (!prepared) petShift = ease(showT / 0.4) * 128 * petS;          /* off to the stage, out of the mirror's frame */
        else petShift = -(1 - ease((showT - POSE1) / 0.4)) * 128 * petS;   /* and back in from the other side */
        rackFade = clamp(1 - showT / 0.3, 0, 1);
        open = showT < POSE1 ? ease((showT - 0.2) / 0.5) : 1 - ease((showT - POSE1) / (CLOSE1 - POSE1));
        if (before < WALK1 && showT >= WALK1) arrive();
        if (before < POSE1 && showT >= POSE1) {
            if (lives <= 0) ended = true;
            else prepare(true);
        }
        if (showT >= CLOSE1) {
            open = 0; petShift = 0;
            if (ended) gameOver(); else deal();
        }
    }
    function gameOver() {
        state = 'over';
        api.end({
            score: score, win: false,
            text: (made ? 'The show is over' : 'Stage fright') + '\n' + made + (made === 1 ? ' change' : ' changes') + ' made in time' +
                (bestStreak > 1 ? ', ' + bestStreak + ' perfect in a row' : '')
        });
    }
    function update(dt) {
        if (missT > 0) missT -= dt;
        if (lifeT > 0) lifeT -= dt;
        if (noteT > 0) noteT -= dt;
        pop.head = Math.max(0, pop.head - dt * 4); pop.body = Math.max(0, pop.body - dt * 4); pop.extra = Math.max(0, pop.extra - dt * 4);
        updateCards(dt);
        if (state === 'deal') {
            clock += dt;
            if (clock > cards.length * 0.022 + 0.16) state = 'pick';
        } else if (state === 'pick') {
            left -= dt;
            if (twist.roll) rollOff += rollV * dt;
            if (twist.mix && !mixed && left < total * 0.55) { mixed = true; mixRack(); }
            if (left <= 0) finish(false);
        } else if (state === 'show') updateShow(dt);
    }
