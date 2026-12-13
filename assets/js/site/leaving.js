/* A sign that a tap worked: on a slow connection the old page stays on screen until the new one arrives, so a tapped
   link looked dead for seconds. Now, the moment a link to another page of this site is clicked, html gets the class
   "leaving": a thin bar runs along the top of the screen (styles at the end of assets/css/common/main.css), and a tab
   of the sidebar or tab bar (.pn-tab, play-nav.html and site-nav.html) is lit at once as the current one. Scripts that
   open a page themselves (the key, assets/js/lab/play.js; the flag, assets/js/site/flag.js) call window.siteLeaving().
   Back to this page from the browser's cache (the back button): everything as it was. Same links as prefetch.js:
   this site's pages only, no files, no #jumps on the same page, no new tabs, no clicks with Ctrl, Cmd or Shift.
   Bundled with footer.js (layouts/partials/footer.html). */
(function () {
    'use strict';
    var root = document.documentElement, lit = null, was = null, timer = null;
    function leaving(tab) {
        root.classList.add('leaving');
        if (tab && tab.getAttribute('aria-current') !== 'page') {
            var nav = tab.closest('nav');
            was = nav ? nav.querySelector('.pn-tab[aria-current]') : null;
            if (was) was.removeAttribute('aria-current');
            tab.setAttribute('aria-current', 'page');
            lit = tab;
        }
        /* a page that never comes (offline, stopped by the visitor): the bar goes away after a while */
        clearTimeout(timer);
        timer = setTimeout(back, 20000);
    }
    function back() {
        clearTimeout(timer);
        root.classList.remove('leaving');
        if (lit) lit.removeAttribute('aria-current');
        if (was) was.setAttribute('aria-current', 'page');
        lit = was = null;
    }
    window.siteLeaving = function () { leaving(null); };
    /* on window, after every handler on the page: a click a page's own script took over (preventDefault) is left alone */
    window.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.origin !== location.origin) return;
        if (a.pathname === location.pathname && a.search === location.search) return;   /* a jump on this page */
        if (/\.[a-z0-9]{2,5}$/i.test(a.pathname) && !/\.html$/i.test(a.pathname)) return; /* a file */
        leaving(a.classList.contains('pn-tab') ? a : null);
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) back(); });
})();
