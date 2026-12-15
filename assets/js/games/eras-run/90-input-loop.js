
    /* ---------- input, the loop and the start ---------- */
    function begin() {
        if (state !== 'ready') return;
        state = 'run'; hint.hidden = true;
        cruise = L.v0; speedF = 1; speed = cruise;
        genZ = dist + cruise * 1.6; prevPass = 7;
        bannerT = BANNER_T;
        sprites(0);
    }
    function act(what) {
        if (state === 'over') return;
        begin();
        if (what === 'left') wantLane(-1);
        else if (what === 'right') wantLane(1);
        else if (what === 'jump') wantJump();
        else wantSlide();
    }

    /* touch and mouse: a swipe acts as soon as it is long enough, a short touch without a swipe is a jump */
    var tId = -1, tX = 0, tY = 0, tT = 0, tDone = false;
    api.on(wrap, 'pointerdown', function (e) {
        e.preventDefault();
        tId = e.pointerId; tX = e.clientX; tY = e.clientY; tT = performance.now(); tDone = false;
    });
    api.on(wrap, 'pointermove', function (e) {
        if (e.pointerId !== tId || tDone) return;
        var dx = e.clientX - tX, dy = e.clientY - tY;
        if (Math.abs(dx) < 22 && Math.abs(dy) < 22) return;
        tDone = true;
        if (Math.abs(dx) > Math.abs(dy)) act(dx > 0 ? 'right' : 'left'); else act(dy > 0 ? 'slide' : 'jump');
    });
    function pointerUp(e) {
        if (e.pointerId !== tId) return;
        tId = -1;
        if (!tDone && e.type === 'pointerup' && performance.now() - tT < 400) act('jump');
    }
    api.on(window, 'pointerup', pointerUp);
    api.on(window, 'pointercancel', pointerUp);
    api.on(wrap, 'contextmenu', function (e) { e.preventDefault(); });
    api.on(wrap, 'touchmove', function (e) { e.preventDefault(); }, { passive: false });

    function keyOf(e) {
        var c = e.code;
        if (c === 'ArrowLeft' || c === 'KeyA') return 'left';
        if (c === 'ArrowRight' || c === 'KeyD') return 'right';
        if (c === 'ArrowUp' || c === 'KeyW' || c === 'Space') return 'jump';
        if (c === 'ArrowDown' || c === 'KeyS') return 'slide';
        return '';
    }
    api.on(document, 'keydown', function (e) {
        var k = keyOf(e);
        if (!k || state === 'over' || e.ctrlKey || e.metaKey || e.altKey) return;
        var a = document.activeElement;                    /* space must not also press a focused button */
        if (a && (a.tagName === 'BUTTON' || a.tagName === 'SELECT')) a.blur();
        e.preventDefault();
        if (e.repeat) return;
        if (k === 'slide') pet.keySlide = true;             /* holding the key keeps the slide going */
        act(k);
    });
    api.on(document, 'keyup', function (e) { if (keyOf(e) === 'slide') pet.keySlide = false; });

    api.loop(function (dt) {
        dt = Math.min(dt, 0.05);
        update(dt);
        draw();
    });

    api.score(0);
    sprites(0);
    fit(api.size());
    api.onResize(fit);
});
