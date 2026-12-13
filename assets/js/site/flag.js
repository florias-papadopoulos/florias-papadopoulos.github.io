/* The flag in the top right corner (baseof.html): the door to the Switzerland page. Its live maps come from swisstopo,
   so the first time it asks (layouts/partials/switzerland/consent.html); "Remember my choice in this browser" keeps the
   yes in localStorage 'ch-maps-ok', otherwise the yes holds for this tab only (sessionStorage), which map.js reads.
   Bundled after play.js. */
(function () {
    'use strict';
    var flag = document.querySelector('.flag-btn'), box = document.getElementById('ch-flag-consent');
    if (!flag || !box || flag.hasAttribute('data-here')) return;
    var back = box.parentNode;
    function ok() {
        try { return localStorage.getItem('ch-maps-ok') === '1' || sessionStorage.getItem('ch-maps-ok') === '1'; } catch (e) { return false; }
    }
    function close() {
        back.hidden = true;
        document.removeEventListener('keydown', onKey);
        flag.focus();
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    /* a head start: when the pointer or a finger reaches the flag of a visitor who already said yes, the browser
       fetches the map engine (its largest file), so the Switzerland page draws sooner; once, and not on slow or
       data-saving connections */
    var warmed = false;
    function warm() {
        var c = navigator.connection;
        if (warmed || !ok() || (c && (c.saveData || /2g/.test(c.effectiveType || '')))) return;
        warmed = true;
        var l = document.createElement('link');
        l.rel = 'modulepreload';
        l.href = flag.getAttribute('data-engine');
        document.head.appendChild(l);
    }
    flag.addEventListener('pointerenter', warm);
    flag.addEventListener('touchstart', warm, { passive: true });
    flag.addEventListener('focus', warm);
    flag.addEventListener('click', function (e) {
        if (ok()) return;
        e.preventDefault();
        back.hidden = false;
        document.addEventListener('keydown', onKey);
        box.querySelector('.ch-consent-yes').focus();
    });
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    box.querySelector('.ch-consent-no').addEventListener('click', close);
    box.querySelector('.ch-consent-yes').addEventListener('click', function () {
        try {
            if (box.querySelector('.ch-consent-remember').checked) localStorage.setItem('ch-maps-ok', '1');
            sessionStorage.setItem('ch-maps-ok', '1');
        } catch (e) { /* no storage: the page asks once more */ }
        if (window.siteLeaving) window.siteLeaving();
        location.href = flag.href;
    });
})();
