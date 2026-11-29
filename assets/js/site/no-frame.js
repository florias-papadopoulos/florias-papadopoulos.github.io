/* The pages that take an owner key (/stats/, /live/admin/, /live/present/) never show inside a frame. GitHub Pages
   cannot send the frame-ancestors or X-Frame-Options header, and a CSP in a <meta> tag ignores frame-ancestors, so
   another site could load these pages in an invisible frame and trick a click on one of their buttons. This file is
   written into the <head> (layouts/partials/inline-js.html, from head.html and live-head.html) and runs before anything is drawn: in a frame the
   page stays blank and asks to open as the whole tab instead (most browsers refuse that without a click, then the frame
   just stays empty). The site itself frames none of its pages. */
(function () {
    'use strict';
    var framed;
    try { framed = window.top !== window.self; } catch (e) { framed = true; }
    if (!framed) return;
    document.documentElement.style.display = 'none';
    try { window.top.location = window.self.location.href; } catch (e) { /* refused by the browser: stays blank */ }
})();
