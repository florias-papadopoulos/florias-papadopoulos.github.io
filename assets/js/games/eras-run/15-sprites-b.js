
    /* ---------- hazard sprites of eras 7 to 12, the star and the follow spot ---------- */
    /* 7 Lover: a small pastel cloud, a big heart on a striped stand, a line of hanging hearts */
    PAINT[6] = {
        low: function () {
            puffs([[-0.22, 0.18, 0.2, 0.16], [0.22, 0.17, 0.2, 0.15], [0, 0.3, 0.25, 0.21], [0, 0.11, 0.36, 0.1]], '#e6f3ff');
            line([-0.2, 0.1, 0.2, 0.1], '#bcdcf7', 0.04);
            heart(0.02, 0.3, 0.085, '#f29ac0', 0.022);
        },
        block: function () {
            box(-0.36, 0, 0.72, 0.62, 0.05, '#cfe6fb');
            box(-0.2, 0, 0.13, 0.62, 0, '#fff2a0', 0.02); box(0.07, 0, 0.13, 0.62, 0, '#fff2a0', 0.02);
            box(-0.4, 0.56, 0.8, 0.1, 0.03, '#ffffff');
            heart(0, 1.12, 0.47, '#f29ac0');
            line([-0.24, 1.3, -0.3, 1.18, -0.26, 1.06], '#ffd3e6', 0.06, true);
        },
        high: function () {
            posts('#e9b8d0');
            cord([-1.74, 1.5, 0, 1.4, 1.74, 1.5], '#ffffff', 0.03, true);
            var cols = ['#f29ac0', '#a8d8ff', '#fff2a0'], i, x, y;
            for (i = 0; i < 6; i++) {
                x = -1.4 + i * 0.56; y = i % 2 ? 1.0 : 1.1;
                line([x, 1.42, x, y + 0.1], INK, 0.025);
                heart(x, y, 0.27, cols[i % 3]);
            }
        }
    };
    /* 8 folklore: a fallen log, a pine tree, cardigans with stars on a line */
    function cardigan(cx, top) {
        poly([cx - 0.2, top, cx - 0.5, top - 0.5, cx - 0.36, top - 0.6, cx - 0.16, top - 0.24], '#efe9da');
        poly([cx + 0.2, top, cx + 0.5, top - 0.5, cx + 0.36, top - 0.6, cx + 0.16, top - 0.24], '#efe9da');
        poly([cx - 0.22, top, cx + 0.22, top, cx + 0.26, top - 0.62, cx - 0.26, top - 0.62], '#f6f1e4');
        box(cx - 0.27, top - 0.66, 0.54, 0.08, 0.02, '#3d4347', 0.025);
        line([cx - 0.1, top, cx, top - 0.22, cx + 0.1, top], '#3d4347', 0.05);
        line([cx, top - 0.22, cx, top - 0.58], '#3d4347', 0.05);
        oval(cx, top - 0.34, 0.022, 0.022, '#f6f1e4', 0); oval(cx, top - 0.47, 0.022, 0.022, '#f6f1e4', 0);
        star5(cx - 0.36, top - 0.42, 0.065, '#3d4347', 0); star5(cx + 0.36, top - 0.42, 0.065, '#3d4347', 0);
    }
    PAINT[7] = {
        low: function () {
            box(-0.26, 0.28, 0.08, 0.17, 0.03, '#8a8070');
            box(-0.45, 0.02, 0.84, 0.34, 0.15, '#8a8070');
            oval(0.36, 0.19, 0.1, 0.17, '#d4cab3'); oval(0.36, 0.19, 0.05, 0.085, '#b9ad93', 0.02);
            line([-0.34, 0.14, -0.14, 0.14], '#5f574b', 0.025); line([-0.06, 0.24, 0.16, 0.24], '#5f574b', 0.025); line([-0.3, 0.26, -0.2, 0.26], '#5f574b', 0.025);
            puffs([[-0.08, 0.37, 0.1, 0.05], [0.05, 0.38, 0.09, 0.05]], '#6f8a72');
        },
        block: function () {
            box(-0.07, 0, 0.14, 0.3, 0.02, '#6b5a48');
            poly([-0.47, 0.22, 0, 0.98, 0.47, 0.22], '#3f5a4e'); poly([-0.39, 0.72, 0, 1.44, 0.39, 0.72], '#4a6a5b'); poly([-0.29, 1.18, 0, 1.9, 0.29, 1.18], '#57796a');
            line([-0.2, 0.42, 0, 0.36, 0.2, 0.42], '#2f463c', 0.03, true); line([-0.16, 0.9, 0, 0.85, 0.16, 0.9], '#3a5548', 0.03, true);
        },
        high: function () {
            posts('#7a7468');
            cord([-1.74, 1.5, 0, 1.44, 1.74, 1.5], '#f4f4ee', 0.025, true);
            cardigan(-1.12, 1.44); cardigan(0, 1.42); cardigan(1.12, 1.44);
        }
    };
    /* 9 evermore: a pile of autumn leaves, a cabin wall, willow branches hanging down */
    PAINT[8] = {
        low: function () {
            puffs([[-0.24, 0.12, 0.22, 0.12], [0.24, 0.12, 0.22, 0.12], [0, 0.22, 0.27, 0.21]], '#b5713c');
            var cols = ['#d98a2b', '#e8b548', '#8f4a1e', '#c0392b'], pts = [-0.3, 0.1, 0.4, -0.12, 0.2, -0.5, 0.06, 0.12, 0.9, 0.24, 0.14, 0.3, 0.02, 0.32, -0.7, 0.14, 0.3, 0.1, -0.2, 0.3, 1.2, 0.3, 0.08, -0.9, 0.38, 0.06, 0.2, -0.42, 0.05, -0.2], i;
            for (i = 0; i < pts.length; i += 3) oval(pts[i], pts[i + 1], 0.095, 0.05, cols[(i / 3) % 4], 0.022, pts[i + 2]);
        },
        block: function () {
            poly([-0.5, 1.58, 0, 1.92, 0.5, 1.58], '#5a3418');
            var i, y;
            for (i = 0; i < 5; i++) {
                y = i * 0.32;
                box(-0.45, y, 0.9, 0.32, 0.14, i % 2 ? '#99613a' : '#84522c');
                oval(-0.37, y + 0.16, 0.05, 0.1, '#dcbd8e', 0.02); oval(0.37, y + 0.16, 0.05, 0.1, '#dcbd8e', 0.02);
            }
            box(-0.17, 0.66, 0.34, 0.42, 0.02, '#ffd97a', 0.035);
            line([0, 0.66, 0, 1.08], INK, 0.03); line([-0.17, 0.87, 0.17, 0.87], INK, 0.03);
        },
        high: function () {
            posts('#6b4a2a');
            var cols = ['#9a9a3a', '#c9a23a', '#b5713c'], x, i, len, bend;
            for (x = -1.62, i = 0; x < 1.65; x += 0.15, i++) {
                len = 0.52 + ((i * 7) % 5) * 0.045; bend = ((i * 5) % 3 - 1) * 0.05;
                line([x, 1.46, x + bend, 1.46 - len * 0.5, x + bend * 2, 1.46 - len], INK, 0.1, true);
            }
            for (x = -1.62, i = 0; x < 1.65; x += 0.15, i++) {
                len = 0.52 + ((i * 7) % 5) * 0.045; bend = ((i * 5) % 3 - 1) * 0.05;
                line([x, 1.46, x + bend, 1.46 - len * 0.5, x + bend * 2, 1.46 - len], cols[i % 3], 0.055, true);
            }
            cord([-1.74, 1.46, -0.6, 1.52, 0.5, 1.44, 1.74, 1.5], '#6b4a2a', 0.09, true);
        }
    };
    /* 10 Midnights: a crescent moon, a tall clock at twelve, a bar of hanging stars */
    PAINT[9] = {
        low: function () {
            crescent(0, 0.38, 0.36, '#f5e9b0');
            star5(0, 0.4, 0.1, '#fff6cf', 0.025);
        },
        block: function () {
            box(-0.3, 0, 0.6, 0.1, 0.02, '#1a2052');
            box(-0.22, 0.1, 0.44, 0.74, 0.03, '#27306b');
            box(-0.1, 0.2, 0.2, 0.5, 0.03, '#131a4a', 0.025);
            line([0, 0.68, 0.04, 0.36], '#d9c979', 0.025); oval(0.04, 0.33, 0.05, 0.05, '#d9c979', 0.02);
            oval(0, 1.26, 0.46, 0.46, '#27306b'); oval(0, 1.26, 0.37, 0.37, '#f1ecff', 0.03);
            for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; line([Math.sin(a) * 0.29, 1.26 + Math.cos(a) * 0.29, Math.sin(a) * 0.33, 1.26 + Math.cos(a) * 0.33], '#27306b', i % 3 ? 0.02 : 0.04); }
            line([0, 1.26, 0, 1.55], '#27306b', 0.04); line([0, 1.26, 0, 1.45], '#6a5fc0', 0.07);
            oval(0, 1.26, 0.045, 0.045, '#27306b', 0);
            star5(0, 1.84, 0.1, '#f5e9b0', 0.025);
        },
        high: function () {
            posts('#8e86c9');
            box(-1.76, 1.42, 3.52, 0.09, 0.03, '#b9a8f0');
            for (var i = 0; i < 7; i++) {
                var x = -1.5 + i * 0.5, y = i % 2 ? 0.98 : 1.1;
                line([x, 1.42, x, y + 0.16], INK, 0.022);
                if (i % 2) star5(x, y, 0.2, '#cfc6f5'); else star5(x, y, 0.21, '#f5e9b0');
            }
        }
    };
    /* 11 The Tortured Poets Department: a typewriter, an ink bottle with a quill, written pages on a line */
    PAINT[10] = {
        low: function () {
            box(-0.2, 0.4, 0.4, 0.3, 0.01, '#fbf6ea', 0.03);
            line([-0.14, 0.62, 0.12, 0.62], '#8a7a62', 0.018); line([-0.14, 0.56, 0.14, 0.56], '#8a7a62', 0.018); line([-0.14, 0.5, 0.06, 0.5], '#8a7a62', 0.018);
            oval(-0.44, 0.39, 0.04, 0.065, '#2b2520'); oval(0.44, 0.39, 0.04, 0.065, '#2b2520');
            box(-0.42, 0.33, 0.84, 0.11, 0.05, '#2b2520');
            poly([-0.38, 0.12, 0.38, 0.12, 0.3, 0.34, -0.3, 0.34], '#5a4e40');
            box(-0.4, 0, 0.8, 0.13, 0.03, '#3d352c');
            for (var i = 0; i < 7; i++) { oval(-0.24 + i * 0.08, 0.19, 0.027, 0.022, '#efe6d3', 0.012); if (i < 6) oval(-0.2 + i * 0.08, 0.27, 0.027, 0.022, '#efe6d3', 0.012); }
        },
        block: function () {
            line([0.02, 1.2, 0.27, 2.0], INK, 0.035);
            oval(0.2, 1.74, 0.12, 0.34, '#f6efe0', LW, -0.3);
            line([0.12, 1.5, 0.27, 2.0], '#8a7a62', 0.02);
            line([0.14, 1.72, 0.24, 1.7], '#8a7a62', 0.016); line([0.18, 1.86, 0.28, 1.84], '#8a7a62', 0.016); line([0.1, 1.6, 0.2, 1.56], '#8a7a62', 0.016);
            box(-0.4, 0, 0.8, 1.0, 0.1, '#2e2c3a');
            box(-0.3, 0.2, 0.6, 0.54, 0.03, '#f1e8d6', 0.03);
            line([-0.2, 0.6, 0.2, 0.6], '#6b5d4d', 0.03); line([-0.2, 0.5, 0.12, 0.5], '#6b5d4d', 0.02); line([-0.2, 0.42, 0.18, 0.42], '#6b5d4d', 0.02);
            sg.beginPath(); sg.moveTo(0, 0.38); sg.quadraticCurveTo(0.07, 0.29, 0, 0.26); sg.quadraticCurveTo(-0.07, 0.29, 0, 0.38); fin('#2e2c3a', 0);
            line([-0.31, 0.86, -0.31, 0.82], '#6f6c82', 0.05);
            box(-0.17, 1.0, 0.34, 0.2, 0.03, '#2e2c3a');
            box(-0.22, 1.17, 0.44, 0.1, 0.03, '#8a7a62');
        },
        high: function () {
            posts('#6b5d4d');
            cord([-1.74, 1.5, 0, 1.44, 1.74, 1.5], '#d8cbb0', 0.025, true);
            for (var i = 0; i < 6; i++) {
                sg.save(); sg.translate(-1.4 + i * 0.56, 1.44); sg.rotate(i % 2 ? 0.07 : -0.06);
                box(-0.22, -0.6, 0.44, 0.6, 0.01, '#fbf6ea');
                for (var j = 0; j < 5; j++) line([-0.15, -0.14 - j * 0.09, j === 4 ? 0.02 : 0.15 - (j % 2) * 0.05, -0.14 - j * 0.09], '#8a7a62', 0.02);
                box(-0.04, -0.07, 0.08, 0.12, 0.01, '#8a7a62', 0.02);
                sg.restore();
            }
        }
    };
    /* 12 The Life of a Showgirl: a hat box, a feather fan on a stand, a bar of spotlights */
    PAINT[11] = {
        low: function () {
            box(-0.36, 0, 0.72, 0.3, 0.04, '#f0792b');
            box(-0.24, 0, 0.1, 0.3, 0, '#7fd6c2', 0.02); box(-0.05, 0, 0.1, 0.3, 0, '#7fd6c2', 0.02); box(0.14, 0, 0.1, 0.3, 0, '#7fd6c2', 0.02);
            box(-0.4, 0.27, 0.8, 0.13, 0.04, '#7fd6c2');
            oval(-0.11, 0.5, 0.11, 0.075, '#fff5e6', LW, 0.4); oval(0.11, 0.5, 0.11, 0.075, '#fff5e6', LW, -0.4);
            oval(0, 0.47, 0.045, 0.045, '#fff5e6', 0.03);
        },
        block: function () {
            box(-0.24, 0, 0.48, 0.14, 0.03, '#c9a23a'); box(-0.06, 0.14, 0.12, 0.42, 0.02, '#e2c05a');
            var order = [-3, 3, -2, 2, -1, 1, 0], cols = ['#f0792b', '#7fd6c2', '#ffb070', '#7fd6c2'], i, a, n;
            for (i = 0; i < 7; i++) {
                n = order[i]; a = n * 0.105;
                oval(Math.sin(a) * 0.74, 0.54 + Math.cos(a) * 0.74, 0.115, 0.6, cols[Math.abs(n)], LW, -a);
                line([Math.sin(a) * 0.2, 0.54 + Math.cos(a) * 0.2, Math.sin(a) * 1.22, 0.54 + Math.cos(a) * 1.22], INK, 0.018);
            }
            oval(0, 0.56, 0.1, 0.1, '#e2c05a');
        },
        high: function () {
            posts('#c9a23a');
            box(-1.76, 1.34, 3.52, 0.17, 0.03, '#3a1a0a');
            var i;
            for (i = 0; i < 14; i++) oval(-1.62 + i * 0.25, 1.425, 0.04, 0.04, '#ffe9a8', 0.012);
            for (i = 0; i < 5; i++) lamp(-1.3 + i * 0.65, 1.34, i % 2 ? '#7fd6c2' : '#f0792b', '#fff5d0');
        }
    };

    /* the star (a rare pickup), painted like the hazards with a white edge, and the follow spot under the pet */
    var starSprite = makeSprite(0.8, 0.8, { ink: '#7a4a00', halo: '#ffffff' }, function () {
        star5(0, 0.4, 0.36, '#ffd23f');
        star5(0, 0.4, 0.17, '#fff3b0', 0);
    });
    var spot = (function () {
        var c = document.createElement('canvas'), x;
        c.width = 128; c.height = 128;
        x = c.getContext('2d');
        var gr = x.createRadialGradient(64, 64, 4, 64, 64, 64);
        gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(0.6, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
        return c;
    })();
