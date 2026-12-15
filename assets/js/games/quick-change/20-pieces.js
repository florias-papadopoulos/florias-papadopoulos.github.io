
    /* ---------- the outfit pieces: three per era (head, body, extra), each with one drawing function ----------
       at: where the piece is drawn. 'head': around the head's centre (the top of the head is at y -15.5).
       'body': on the standing body. 'feet': one boot, around a paw (drawn on every leg). 'paw': held in the raised
       front paw, the grip at (0, 0). 'neck': under the chin, in the body's units. 'side': slung across the body.
       box: the piece's bounds (x0, y0, x1, y1), to fit it on a card. */
    var PIECES = [], BYERA = {};
    function piece(era, slot, at, box, draw) {
        var p = { era: era, slot: slot, at: at, box: box, draw: draw, id: era + '-' + slot };
        PIECES.push(p);
        (BYERA[era] = BYERA[era] || {})[slot] = p;
    }
    function band(c, col) {                                /* a hairband over the top of the head */
        line(c, 'M-16.5-8Q0-23 16.5-8', OL, 5.2); line(c, 'M-16.5-8Q0-23 16.5-8', col, 3);
    }
    /* a body piece: the body's own shape between x0 and x1 in one colour, deco() draws on it (clipped to it) */
    function torso(c, x0, x1, fill, deco) {
        c.save();
        c.beginPath(); c.rect(x0, 30, x1 - x0, 40); c.clip();
        P(c, BODY, fill, 0);
        c.clip(pth(BODY));
        if (deco) deco();
        c.restore();
        c.save();
        c.beginPath(); c.rect(x0, 30, x1 - x0, 40); c.clip();
        P(c, BODY, null, 1.6);
        c.restore();
        c.save();
        c.clip(pth(BODY));
        c.beginPath(); c.moveTo(x0, 30); c.lineTo(x0, 70); c.moveTo(x1, 30); c.lineTo(x1, 70); paint(c, null, 1.4);
        c.restore();
    }
    function fringe(c, x0, x1, y0, y1, col, step) {        /* hanging threads */
        c.beginPath();
        for (var x = x0; x <= x1; x += step) { c.moveTo(x, y0); c.lineTo(x - 0.7, y1); }
        paint(c, null, 1.1, col);
    }
    /* a boot around a paw at (0, 0): the leg comes down from above. kind: 'point' (pointed toe, notched top) or
       'round' (round toe, a cuff); deco() draws the era's sign on the shaft */
    function boot(c, col, dark, cuff, kind, deco) {
        if (kind === 'point') {
            P(c, 'M-6.8-17L-1-14L5-17L5-5.5C9-5.5 12.5-2 13 2.6L13 4.4L-6.8 4.4z', col);
            P(c, 'M-6.8 1.6h4.4v2.8h-4.4z', dark, 0.8);
        } else {
            P(c, 'M-6.8-16.5Q-1-18 5-16.5L5-5C8.6-5 10.8-2.4 10.8 1.4L10.8 4.4L-6.8 4.4z', col);
            P(c, 'M-6.8-16.5Q-1-18 5-16.5L5-12.6Q-1-14-6.8-12.6z', cuff, 1);
        }
        line(c, 'M-6.6 2.4H' + (kind === 'point' ? 12.8 : 10.6), dark, 1.1);
        if (deco) deco();
    }
    var WHITE = '#ffffff';

    /* 1. Debut: green, a butterfly, cowboy boots */
    piece('debut', 'head', 'head', [-25, -36, 25, -8], function (c, E) {
        P(c, 'M-12-15C-13.5-31-8-35-4-32Q0-29.5 4-32C8-35 13.5-31 12-15z', E.c);
        P(c, 'M-12.3-21Q0-17 12.3-21L12.1-16.5Q0-13-12.1-16.5z', E.d, 0);
        P(c, 'M-24-18Q-13-11 0-11.5Q13-11 24-18Q20-9.5 0-9Q-20-9.5-24-18z', E.c);
        butterfly(c, 0, -24.5, 3.6, E.a);
    });
    piece('debut', 'body', 'body', [29, 33, 81, 72], function (c, E) {
        torso(c, 32, 78, E.c, function () {
            for (var i = 0; i < 12; i++) dot(c, 36 + (i % 6) * 8 + (i > 5 ? 4 : 0), i > 5 ? 57 : 40, 1.1, E.l);
            butterfly(c, 55, 49, 5.4, E.a);
        });
        scallops(c, 36, 74.4, 63.4, 3.2, E.l);
    });
    piece('debut', 'extra', 'feet', [-8, -19, 14, 6], function (c, E) {
        boot(c, E.c, E.a2, E.l, 'point', function () {
            line(c, 'M-4.4-11.5q3.4 5 6.8 0M-3.4-7q2.4 3 4.8 0', E.l, 1);
        });
    });

    /* 2. Fearless: gold, fringe, a guitar that sparkles */
    piece('fearless', 'head', 'head', [-20, -33, 20, -6], function (c, E) {
        band(c, E.c);
        star(c, -11.5, -18, 3.6, E.l, 0.9); star(c, 11.5, -18, 3.6, E.l, 0.9);
        star(c, 0, -23, 8.6, E.c, 1.3);
        spark(c, -1.6, -24.5, 2.6, WHITE);
    });
    piece('fearless', 'body', 'body', [29, 33, 81, 74], function (c, E) {
        fringe(c, 36, 76, 61, 72, E.d, 2.3);
        torso(c, 33, 78, E.c, function () {
            fringe(c, 34, 78, 46, 55, E.d, 2.3);
            line(c, 'M30 46h50', E.l, 1.4);
            spark(c, 42, 40.5, 2.6, WHITE); spark(c, 58, 40, 2, WHITE); spark(c, 70, 42, 2.4, WHITE);
            spark(c, 48, 59.5, 2, WHITE); spark(c, 64, 59, 2.4, WHITE);
        });
    });
    piece('fearless', 'extra', 'side', [-12, -42, 12, 13], function (c, E) {
        P(c, 'M-1.7-12h3.4v-22h-3.4z', E.a2);
        P(c, 'M-2.8-34h5.6v-6.5h-5.6z', E.d);
        P(c, 'M0-13C6-13 7.5-8 5.5-4.5C11.5-2 11.5 11 0 11C-11.5 11-11.5-2-5.5-4.5C-7.5-8-6-13 0-13z', E.c);
        dot(c, 0, -1.5, 2.7, OL);
        line(c, 'M-.8-36V5M.8-36V5', E.a, 0.5);
        P(c, 'M-3.6 4.6h7.2v1.9h-7.2z', E.d, 0.6);
        spark(c, -5.6, 4, 2.6, WHITE); spark(c, 5.6, -8.4, 1.9, WHITE); spark(c, 5.8, 6.4, 1.7, WHITE); spark(c, -4.4, -9, 1.5, WHITE);
    });

    /* 3. Speak Now: purple, a ball gown, violet flowers */
    piece('speaknow', 'head', 'head', [-20, -27, 20, -5], function (c, E) {
        band(c, E.a2);
        flower(c, -14, -11.5, 3.8, E.l, E.a); flower(c, 14, -11.5, 3.8, E.l, E.a);
        flower(c, -8, -17, 4.4, E.c, E.a); flower(c, 8, -17, 4.4, E.c, E.a);
        flower(c, 0, -19.5, 4.8, E.l, E.a);
    });
    piece('speaknow', 'body', 'body', [16, 31, 81, 82], function (c, E) {
        torso(c, 46, 78, E.c, function () {
            P(c, 'M72 30h8v40h-8z', E.l, 0);
            flower(c, 64, 44, 3.4, E.l, E.a);
        });
        P(c, 'M54 35.2C40 30 22 36 18.5 52C16.5 62 18.5 72 22 79.5H59.5C62.5 68 60.5 48 54 35.2z', E.c, 1.6);
        line(c, 'M19 57Q39 66 60.6 59M19.6 68Q40 77 60.8 70', E.d, 1.2);
        scallops(c, 22.4, 59.6, 79, 3.1, E.l);
        flower(c, 36, 45, 3.6, E.l, E.a); flower(c, 47, 50, 3, E.l, E.a);
    });
    piece('speaknow', 'extra', 'paw', [-10, -26, 13, 3], function (c, E) {
        line(c, 'M0 0L-5-14M0 0L1.5-18M0 0L7-13', E.a2, 1.2);
        P(c, 'M-3.2 1.4L-6.8-10.5Q1-7.5 8.4-10L3.2 1.4z', E.l);
        flower(c, 1.5, -12.5, 3, E.l, E.a);
        flower(c, -5, -15, 3.6, E.c, E.a); flower(c, 7.4, -14.5, 3.6, E.c, E.a); flower(c, 1.6, -20, 4, E.c, E.a);
        dot(c, 0, -3.4, 1.7, E.d, 0.6);
    });

    /* 4. Red: red, a scarf, a black hat, heart sunglasses */
    piece('red', 'head', 'head', [-22, -33, 22, 6], function (c, E) {
        P(c, 'M-11-15C-12-29.5-9-31.5 0-31.5C9-31.5 12-29.5 11-15z', E.a);
        P(c, 'M-11.5-21Q0-18 11.5-21L11.2-16Q0-13-11.2-16z', E.c, 0);
        P(c, 'M-21-15Q0-8.5 21-15Q21-11 0-9.5Q-21-11-21-15z', E.a);
        line(c, 'M-2.2-2.2q1.8-1.6 3.8 0M-13-3.4l-5-1.4M14-3.4l5-1.4', E.d, 1.3);
        heart(c, -7.2, -1.2, 5.6, alpha(E.c, 0.55), 1.7, E.d); heart(c, 8.2, -1.2, 5.6, alpha(E.c, 0.55), 1.7, E.d);
        line(c, 'M-10-3.4q1-1.6 2.6-1.8M5.4-3.4q1-1.6 2.6-1.8', WHITE, 0.9);
    });
    piece('red', 'body', 'body', [28, 33, 81, 67], function (c, E) {
        torso(c, 31, 78, E.c, function () {
            P(c, 'M70 30h10v40h-10z', E.d, 0);
            P(c, 'M28 58.5h50v8h-50z', E.d, 0);
            heart(c, 44, 46.5, 5.2, WHITE, 0.9);
        });
        dot(c, 58, 42.5, 1.5, E.a, 0.5); dot(c, 58, 48.5, 1.5, E.a, 0.5); dot(c, 58, 54.5, 1.5, E.a, 0.5);
    });
    piece('red', 'extra', 'neck', [63, 48, 97, 74], function (c, E) {
        P(c, 'M73 56l-3.4 15 3.4-.8 1.6 2.2 2-1.8 2.8 1.2 .8-15z', E.c);
        line(c, 'M71.4 62.5h8.6M70.6 66.8h9', E.d, 1.3);
        P(c, 'M66.5 50.5Q79 58 94 50.5L94.6 56.5Q79 64.5 66 56z', E.c);
        line(c, 'M72 53.8l-1 5.4M79 55.8v5.6M86.5 54.6l1 5.4', E.d, 1.3);
        dot(c, 75, 57.5, 2.8, E.c, 1.2);
    });

    /* 5. 1989: sky blue, a seagull, an instant photo */
    piece('y1989', 'head', 'head', [-20, -29, 21, -6], function (c, E) {
        band(c, E.c);
        P(c, 'M8-19.5L-1-26.5Q-2.5-19 .5-13z', E.c); P(c, 'M8-19.5L17.5-26Q20-19.5 17.5-13z', E.c);
        line(c, 'M2.6-21.6l3 1.6M14.4-21.4l-3.4 1.6', E.d, 0.9);
        dot(c, 8, -19.5, 2.9, E.l, 1.1);
    });
    piece('y1989', 'body', 'body', [29, 33, 81, 67], function (c, E) {
        torso(c, 33, 78, E.c, function () {
            P(c, 'M72.5 30h8v40h-8z', E.l, 0);
            P(c, 'M30 58.5h50v8h-50z', E.l, 0);
            line(c, 'M37 59v6M42 59v6M47 59v6M52 59v6M57 59v6M62 59v6M67 59v6', E.d, 0.8);
            line(c, 'M42 49q5.5-8 11 0q5.5-8 11 0', OL, 3.6); line(c, 'M42 49q5.5-8 11 0q5.5-8 11 0', WHITE, 2.1);
        });
    });
    piece('y1989', 'extra', 'paw', [-7, -25, 14, 1], function (c, E) {
        P(c, 'M-5.5-23.5h17.5v22h-17.5z', '#fdfdfb');
        P(c, 'M-3.6-21.6h13.7v13.4h-13.7z', E.c, 0.7);
        P(c, 'M-3.6-11.8h13.7v3.6h-13.7z', E.d, 0);
        dot(c, 7, -18.4, 1.7, E.a2);
        line(c, 'M-1.6-15q2.2-3.6 4.4 0q2.2-3.6 4.4 0', WHITE, 1.3);
    });

    /* 6. reputation: black with silver and dark green, a snake */
    piece('reputation', 'head', 'head', [-22, -26, 23, -3], function (c, E) {
        line(c, 'M-16.5-7.5q-.5 4-3.5 5', E.l, 3.6); line(c, 'M-16.5-7.5q-.5 4-3.5 5', E.c, 2.2);
        line(c, 'M-16.5-7.5Q-17-20.5 0-20.5Q14-20.5 16-13', E.l, 6.6); line(c, 'M-16.5-7.5Q-17-20.5 0-20.5Q14-20.5 16-13', E.c, 5);
        c.setLineDash([1.4, 3.4]); line(c, 'M-16.5-7.5Q-17-20.5 0-20.5Q14-20.5 16-13', E.a2, 1.6); c.setLineDash([]);
        line(c, 'M18.6-7.6l.5 3l1.5 1.3M19.1-4.6l-1.3 1.6', '#e0404a', 0.9);
        oval(c, 17.4, -10.6, 4.4, 3.4, 1, E.c, 1.1, E.l);
        dot(c, 18.6, -11.6, 1, E.a2);
    });
    piece('reputation', 'body', 'body', [29, 33, 81, 67], function (c, E) {
        torso(c, 33, 78, E.c, function () {
            line(c, 'M38 57c5-15 11 5 17-7s10 4 16-6', E.l, 2.8);
            c.setLineDash([1.2, 3.2]); line(c, 'M38 57c5-15 11 5 17-7s10 4 16-6', E.a, 1.3); c.setLineDash([]);
            oval(c, 72, 43, 2.9, 2.2, -0.6, E.l); dot(c, 72.8, 42.5, 0.7, E.a);
            for (var i = 0; i < 7; i++) dot(c, 37 + i * 6.4, 62.2, 0.9, E.l);
        });
    });
    piece('reputation', 'extra', 'feet', [-8, -19, 12, 6], function (c, E) {
        boot(c, E.c, E.l, E.a, 'round', function () {
            line(c, 'M1.4-10.4c-3.6-1.6-4.6 1.6-1.6 2.8s2.4 4.4-1.4 3', E.l, 1.3);
        });
    });

    /* 7. Lover: pink with pastel blue and yellow, a heart, a pastel cloud */
    piece('lover', 'head', 'head', [-20, -32, 20, -6], function (c, E) {
        band(c, E.c);
        heart(c, -11.5, -17.5, 3.4, E.a, 0.9); heart(c, 11.5, -17.5, 3.4, E.a2, 0.9);
        heart(c, 0, -23, 7.2, E.c, 1.3);
        line(c, 'M-3.4-25.6q1-1.8 2.8-2', WHITE, 1.1);
    });
    piece('lover', 'body', 'body', [29, 33, 81, 70], function (c, E) {
        torso(c, 33, 78, E.c, function () {
            P(c, 'M72.5 30h8v40h-8z', E.a2, 0);
            dot(c, 46, 48, 4.6, E.a); dot(c, 52, 45, 5.6, E.a); dot(c, 58.5, 48, 4.6, E.a); P(c, 'M42 48h21v4.6h-21z', E.a, 0);
            heart(c, 67, 55, 3, E.a2); heart(c, 38.5, 42, 2.6, WHITE); heart(c, 39, 57.5, 2.4, E.a2);
        });
        scallops(c, 36, 74.4, 63.4, 3.2, E.a);
    });
    piece('lover', 'extra', 'feet', [-8, -19, 12, 6], function (c, E) {
        boot(c, E.c, E.d, E.a2, 'round', function () { heart(c, -0.8, -7.4, 3.2, E.a, 0.8); });
    });

    /* 8. folklore: grey, a cardigan with stars, pine woods */
    piece('folklore', 'head', 'head', [-19, -36, 19, -8], function (c, E) {
        P(c, 'M-15.5-13C-16.5-33 16.5-33 15.5-13z', E.c);
        P(c, 'M0-27l-3.6 4.4h2l-3.4 4.4h10l-3.4-4.4h2z', E.a2, 0);
        P(c, 'M-15-17.5h30a2 2 0 0 1 2 2v3.5a2 2 0 0 1-2 2h-30a2 2 0 0 1-2-2v-3.5a2 2 0 0 1 2-2z', E.l);
        line(c, 'M-11-16.5v5.6M-5.5-16.5v5.6M0-16.5v5.6M5.5-16.5v5.6M11-16.5v5.6', E.d, 0.8);
        dot(c, 0, -31, 4, E.l, 1.2);
    });
    piece('folklore', 'body', 'body', [29, 33, 81, 67], function (c, E) {
        torso(c, 33, 78, E.l, function () {
            P(c, 'M71 30h10v40h-10z', E.c, 0);
            P(c, 'M30 59h50v8h-50z', E.c, 0);
            line(c, 'M37 59.6v5M42 59.6v5M47 59.6v5M52 59.6v5M57 59.6v5M62 59.6v5M67 59.6v5', E.d, 0.8);
            star(c, 43, 46, 4.2, E.a2); star(c, 56, 51.5, 3, E.a2); star(c, 62.5, 42, 2.6, E.a2);
        });
        dot(c, 74.5, 44, 1.2, E.a2); dot(c, 74.5, 50, 1.2, E.a2); dot(c, 74.5, 56, 1.2, E.a2);
    });
    piece('folklore', 'extra', 'feet', [-8, -19, 12, 6], function (c, E) {
        boot(c, E.c, E.a2, E.l, 'round', function () { star(c, -0.8, -7.4, 3.4, E.a, 0.7); });
    });

    /* 9. evermore: rust and tan plaid, a plaid coat, a braid, a willow */
    function braid(c, x, y, E) {
        for (var i = 0; i < 4; i++) oval(c, x + (i % 2 ? 0.7 : -0.7), y + i * 3.3, 2.5, 2.1, i % 2 ? 0.6 : -0.6, i % 2 ? E.c : E.l, 0.9);
        P(c, 'M' + (x - 1.8) + ' ' + (y + 12.4) + 'l1.8-2 1.8 2 .6 3.6h-4.8z', E.c, 0.9);
    }
    piece('evermore', 'head', 'head', [-22, -31, 22, 14], function (c, E) {
        braid(c, -17.6, -3, E); braid(c, 17.6, -3, E);
        P(c, 'M-17-14q-3.4 6-.6 12l5.4-1.6q-1-5 0-10z', E.c); P(c, 'M17-14q3.4 6 .6 12l-5.4-1.6q1-5 0-10z', E.c);
        P(c, 'M-15.5-12C-16.5-31 16.5-31 15.5-12z', E.c);
        line(c, 'M-7-25.4V-14M7-25.4V-14M-14.6-21h29.2', E.l, 1.7);
        P(c, 'M-16.5-17Q0-12.5 16.5-17L16.5-11.5Q0-7 -16.5-11.5z', E.l);
    });
    piece('evermore', 'body', 'body', [28, 33, 81, 67], function (c, E) {
        torso(c, 31, 78, E.c, function () {
            line(c, 'M38 30v40M48 30v40M58 30v40M68 30v40', E.l, 2.6);
            line(c, 'M28 42h52M28 51h52M28 60h52', E.d, 2);
            line(c, 'M43 30v40M53 30v40M63 30v40M28 46.5h52M28 55.5h52', E.a, 0.7);
            P(c, 'M72 30h9v40h-9z', E.l, 0);
            line(c, 'M72 30v40', E.d, 0.9);
        });
    });
    piece('evermore', 'extra', 'paw', [-6, -28, 22, 3], function (c, E) {
        line(c, 'M0 1.5C-1.5-12 3-22.5 10-24.5C15.5-26 19-21.5 18.6-15', E.a2, 1.7);
        var at = [[1, -9, 2.2], [0.6, -14, 2.4], [3, -19.4, 0.5], [6.4, -22.6, 0.3], [10.4, -24, 0.12], [14.4, -24, -0.08], [17.6, -21, -0.2], [18.4, -15.6, -0.1]];
        for (var i = 0; i < at.length; i++) {
            c.save(); c.translate(at[i][0], at[i][1]); c.rotate(at[i][2]);
            oval(c, 0, 4.6, 1.5, 4.6, 0, i % 3 === 0 ? E.a : i % 3 === 1 ? E.c : E.l, 0.7);
            c.restore();
        }
    });

    /* 10. Midnights: midnight blue with lavender, a clock at twelve, moon and stars */
    piece('midnights', 'head', 'head', [-20, -33, 20, -6], function (c, E) {
        band(c, E.c);
        star(c, -12, -17, 3, E.l, 0.8); star(c, 12.6, -16, 2.6, E.l, 0.8);
        P(c, 'M4.25-30.36A8.5 8.5 0 1 0 5.46-16.49A7.2 7.2 0 0 1 4.25-30.36z', E.l, 1.3);
        star(c, 6.4, -24, 2.3, WHITE, 0.7);
    });
    piece('midnights', 'body', 'body', [29, 33, 81, 67], function (c, E) {
        torso(c, 33, 78, E.c, function () {
            c.save(); c.translate(47, 71); c.scale(0.92, 0.92); P(c, 'M4.25-30.36A8.5 8.5 0 1 0 5.46-16.49A7.2 7.2 0 0 1 4.25-30.36z', E.l, 0); c.restore();
            star(c, 61, 42.5, 3.2, E.a); star(c, 68, 53.5, 2.5, E.l); star(c, 56, 57, 2, E.a); star(c, 38, 58, 1.8, E.l);
            dot(c, 54, 40, 0.8, E.a); dot(c, 72, 44, 0.8, E.a); dot(c, 63, 60.5, 0.8, E.a); dot(c, 39, 40.5, 0.8, E.a);
        });
    });
    piece('midnights', 'extra', 'paw', [-9, -26, 15, 2], function (c, E) {
        line(c, 'M-2.5-3.6l-2.4 3.4M8.5-3.6l2.4 3.4', OL, 1.6);
        dot(c, -3.4, -20.4, 3, E.l, 1.1); dot(c, 9.4, -20.4, 3, E.l, 1.1);
        dot(c, 3, -11.5, 9.4, E.c, 1.3);
        dot(c, 3, -11.5, 7, E.a2, 0.6);
        line(c, 'M3-17.6v1.4M3-6.8v1.4M-3.1-11.5h1.4M7.7-11.5h1.4', E.d, 0.9);
        line(c, 'M2.6-11.5V-15.4', E.d, 1.7); line(c, 'M3.4-11.5V-17', E.d, 0.9);
        dot(c, 3, -11.5, 1.1, E.d);
    });

    /* 11. The Tortured Poets Department: cream and sepia, a quill, ink */
    piece('ttpd', 'head', 'head', [-22, -35, 22, -8], function (c, E) {
        line(c, 'M3-30l1.6-4', E.d, 1.7);
        P(c, 'M-16-12.5C-23-24-7-33 8-29.5C19.5-27 22-17 14-13Q0-9.5-16-12.5z', E.c);
        line(c, 'M-16-12.5Q0-9.5 14-13', E.d, 2.4);
        line(c, 'M-8-18q4-5 10-6', E.a2, 0.9);
    });
    piece('ttpd', 'body', 'body', [29, 33, 81, 71], function (c, E) {
        P(c, 'M35 62l2.8 7 2.8-7 2.8 7 2.8-7 2.8 7 2.8-7 2.8 7 2.8-7 2.8 7 2.8-7 2.8 7 2.8-7 2.8 7 2.8-7z', E.l, 1);
        torso(c, 33, 78, E.c, function () {
            P(c, 'M70.5 30h4.5v40h-4.5z', E.d, 0);
            line(c, 'M37 42q1.5-3 3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0M37 48.5q1.5-3 3 0t3 0t3 0t3 0t3 0t3 0t3 0M37 55q1.5-3 3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0', E.d, 0.9);
            dot(c, 63.5, 48.6, 1.7, E.a); dot(c, 66, 50.4, 0.8, E.a);
        });
    });
    piece('ttpd', 'extra', 'paw', [-8, -32, 10, 9], function (c, E) {
        P(c, 'M0-5.5C-7.5-12-6.5-24 3-31C8.5-26 8.5-12 2-5z', E.c);
        line(c, 'M3-31Q.8-14 0 2.5', E.d, 1.1);
        line(c, 'M-4.4-13l4.6 2.4M-4.6-18.4l5.4 2.6M-3-23.6l4.6 2.4M6.2-14l-4.4 2.2M6.6-19.6l-4.4 2.4', E.d, 0.6);
        P(c, 'M-.9 2L1 2L.2 6.4z', E.a, 0.5);
        dot(c, 0.2, 8, 1, E.a);
    });

    /* 12. The Life of a Showgirl: orange with mint, a feather fan, a spotlight */
    piece('showgirl', 'head', 'head', [-21, -40, 21, -6], function (c, E) {
        var a = [-1, -0.5, 0.5, 1, 0];
        for (var i = 0; i < 5; i++) feather(c, a[i] * 5, -13, a[i] ? 20 : 25, a[i] * 0.95, i % 2 ? E.a : E.c, E.l);
        band(c, E.c);
        dot(c, 0, -16, 3, E.l, 1.1);
    });
    piece('showgirl', 'body', 'body', [17, 24, 81, 67], function (c, E) {
        feather(c, 35, 45, 19, -1.5, E.a, E.l); feather(c, 35, 43, 21, -0.95, E.c, E.l); feather(c, 36, 42, 19, -0.4, E.a, E.l);
        torso(c, 34, 78, E.c, function () {
            for (var i = 0; i < 18; i++) dot(c, 39 + (i % 6) * 6 + (Math.floor(i / 6) % 2 ? 3 : 0), 41 + Math.floor(i / 6) * 6.5, 1.2, E.a2);
            P(c, 'M73.5 30h8v40h-8z', E.l, 0);
            P(c, 'M30 59.5h50v8h-50z', E.l, 0);
        });
        dot(c, 36, 44, 2.6, E.l, 1);
    });
    piece('showgirl', 'extra', 'paw', [-21, -24, 21, 8], function (c, E) {
        var a = [-1.15, 1.15, -0.77, 0.77, -0.38, 0.38, 0];
        for (var i = 0; i < 7; i++) feather(c, 0, -2, 21, a[i], i % 4 < 2 ? E.c : E.a, E.l);
        P(c, 'M-1.7 0h3.4v6.4h-3.4z', E.l, 1);
        dot(c, 0, -2, 3.1, E.l, 1);
    });
