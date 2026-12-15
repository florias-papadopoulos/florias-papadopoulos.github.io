
    /* ---------- input: tap or click a card; number keys, or arrows and Enter ---------- */
    function begin() {                                     /* the first tap or key starts the first change */
        if (state !== 'ready') return false;
        hint.hidden = true;
        deal();
        return true;
    }
    api.on(wrap, 'pointerdown', function (e) {
        e.preventDefault();
        if (state === 'over' || begin()) return;
        var r = wrap.getBoundingClientRect(), i = cardAt(e.clientX - r.left, e.clientY - r.top);
        if (i >= 0) { kbd = false; pick(i); }
    });
    api.on(wrap, 'contextmenu', function (e) { e.preventDefault(); });
    var ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
    var DIGITS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Digit7: 6, Digit8: 7, Digit9: 8, Digit0: 9, Minus: 10, Equal: 11,
        Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3, Numpad5: 4, Numpad6: 5, Numpad7: 6, Numpad8: 7, Numpad9: 8, Numpad0: 9 };
    api.on(document, 'keydown', function (e) {
        if (state === 'over' || e.ctrlKey || e.metaKey || e.altKey) return;
        var enter = e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter', arrow = ARROWS[e.code], digit = DIGITS[e.code];
        if (!enter && !arrow && digit === undefined) return;
        var a = document.activeElement;                    /* Enter and Space must not also press a focused button */
        if (a && (a.tagName === 'BUTTON' || a.tagName === 'SELECT')) a.blur();
        e.preventDefault();
        if (e.repeat && !arrow) return;
        if (begin()) { kbd = true; return; }
        if (state !== 'pick') return;
        if (arrow) moveFocus(arrow[0], arrow[1]);
        else if (enter) { kbd = true; if (focus < 0 || !cards[focus] || cards[focus].st !== 0) focus = firstCard(); else pick(focus); }
        else { var i = cardWithKey(digit); if (i >= 0) { kbd = true; pick(i); } }
    });

    /* ---------- the loop ---------- */
    function draw(now) {
        now = now || 0;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.globalAlpha = 1;
        drawStage(now);
        drawBackstage(now);
        drawCards();
    }
    prepare(false);
    api.score(0);
    fit(api.size());
    api.onResize(fit);
    api.loop(function (dt, now) {
        dt = Math.min(dt, 0.05);                           /* a tab that was away does not eat the time */
        if (state !== 'over') update(dt);
        draw(now);
        drawBits(dt);
    });
});
