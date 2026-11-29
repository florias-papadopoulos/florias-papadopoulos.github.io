/* The cat drawing (layouts/partials/cat-drawing.html, put in here by layouts/partials/cat-svg.html when the site is
   built), filled into every empty <svg data-cat-svg="prefix"> of the page, its ids prefixed (the games' mascot "m-",
   the Simple Crypto sprites "sc-"). Deferred, and placed before the page's other scripts, so the cat, the games and
   the stories find the drawing in place. */
(function () {
    'use strict';
    var DRAWING = {{ . }};
    Array.prototype.forEach.call(document.querySelectorAll('svg[data-cat-svg]'), function (svg) {
        if (svg.firstChild) return;
        svg.innerHTML = DRAWING.split('~P~').join(svg.getAttribute('data-cat-svg') || '');
    });
})();
