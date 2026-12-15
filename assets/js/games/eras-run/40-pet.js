
    /* ---------- the pet, seen from behind and drawn in the canvas with the colours of the visitor's look ----------
       Local units are lane widths with y up and the origin on the ground under the pet. From far to near: front paws,
       ears, head, hind legs, body, tail. A cat has pointed ears, stripes and a long tail that swings; a dog has floppy
       ears that fly up in a jump, a patch on the back and a short tail that wags. The pose blends between running,
       jumping (airK) and sliding on the belly (slideK), and the whole pet leans into a lane change. */
    function pEll(cx, cy, rx, ry, fill, rot, lw) {
        g.beginPath(); g.ellipse(cx, cy, rx, ry, rot || 0, 0, TAU);
        g.fillStyle = fill; g.fill();
        if (lw !== 0) { g.lineWidth = lw || 0.035; g.strokeStyle = C.line; g.stroke(); }
    }
    function pCurve(x0, y0, cx, cy, x1, y1, col, lw) {
        g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1);
        g.lineWidth = lw + 0.055; g.strokeStyle = C.line; g.stroke();
        g.lineWidth = lw; g.strokeStyle = col; g.stroke();
    }
    /* a hind paw; sole: 0 to 1, how much of the sole (with its pads) shows */
    function pPaw(x, y, sole) {
        pEll(x, y, 0.078, 0.05 + sole * 0.025, C.cream, 0, 0.03);
        if (sole > 0.45) {
            g.fillStyle = C.pad;
            g.beginPath(); g.ellipse(x, y - 0.012, 0.034, 0.024, 0, 0, TAU); g.fill();
            g.beginPath(); g.arc(x - 0.04, y + 0.03, 0.013, 0, TAU); g.arc(x, y + 0.045, 0.013, 0, TAU); g.arc(x + 0.04, y + 0.03, 0.013, 0, TAU); g.fill();
        }
    }
    function drawPet(px, py, s) {
        var sl = pet.slideK, up = pet.airK, run = (1 - up) * (1 - sl), i, ga = g.globalAlpha;
        var step = Math.sin(pet.ph), bob = run * Math.abs(Math.cos(pet.ph)) * 0.03;
        var by = lerp(0.31, 0.17, sl) + bob, brx = lerp(0.265, 0.34, sl), bry = lerp(0.24, 0.15, sl) * (1 + up * 0.06);
        var hy = lerp(0.64, 0.37, sl) + bob * 1.4 + up * 0.01, sway = Math.sin(time * 5.5), wag = Math.sin(time * 17);
        g.save();
        g.translate(px, py); g.rotate(pet.lean * 0.9); g.scale(s, -s);
        g.lineJoin = 'round'; g.lineCap = 'round';
        if (star > 0) { g.globalAlpha = ga * 0.35; pEll(0, 0.42, 0.52, 0.5, '#fff2a0', 0, 0); g.globalAlpha = ga; }

        /* front paws: beside the body when running, tucked under the head in a slide */
        var fl = Math.max(0, -step) * run, fr = Math.max(0, step) * run;
        pEll(lerp(-0.215, -0.1, sl), lerp(0.06 + fl * 0.08, hy + 0.04, sl), 0.06, 0.045, C.cream, 0, 0.03);
        pEll(lerp(0.215, 0.1, sl), lerp(0.06 + fr * 0.08, hy + 0.04, sl), 0.06, 0.045, C.cream, 0, 0.03);

        /* head, with the ears */
        if (!C.dog) {
            var ex = lerp(0.185, 0.3, sl), ey = hy + lerp(0.34, 0.2, sl) - up * 0.03;
            for (i = -1; i <= 1; i += 2) {
                g.beginPath(); g.moveTo(i * 0.205, hy + 0.04); g.lineTo(i * ex, ey); g.lineTo(i * 0.03, hy + 0.15); g.closePath();
                g.fillStyle = C.dark; g.fill(); g.lineWidth = 0.035; g.strokeStyle = C.line; g.stroke();
            }
        }
        pEll(0, hy, 0.215, 0.185, C.light);
        if (C.dog) {
            var flap = run * 0.14 * Math.sin(pet.ph * 2) + up * 0.95 + sl * 0.75;
            for (i = -1; i <= 1; i += 2) pEll(i * (0.21 + flap * 0.07), hy - 0.04 + flap * 0.09, 0.078, 0.155, C.ear, i * (0.18 + flap), 0.035);
        } else {
            g.lineWidth = 0.03; g.strokeStyle = C.stripe;
            g.beginPath(); g.moveTo(-0.055, hy + 0.165); g.lineTo(-0.055, hy + 0.1); g.moveTo(0, hy + 0.175); g.lineTo(0, hy + 0.09); g.moveTo(0.055, hy + 0.165); g.lineTo(0.055, hy + 0.1); g.stroke();
        }

        /* hind legs: they kick back in turn and show their pads */
        var ll = Math.max(0, step), lr = Math.max(0, -step);
        var fx = lerp(lerp(0.16, 0.2, up), 0.37, sl), hipY = by - bry * 0.3;
        var fyl = lerp(lerp(0.04 + ll * 0.11, 0.1, up), 0.07, sl), fyr = lerp(lerp(0.04 + lr * 0.11, 0.1, up), 0.07, sl);
        pCurve(-0.15, hipY, -fx, hipY, -fx, fyl, C.fur, 0.1);
        pCurve(0.15, hipY, fx, hipY, fx, fyr, C.fur, 0.1);
        pPaw(-fx, fyl, Math.max(ll, up, sl));
        pPaw(fx, fyr, Math.max(lr, up, sl));

        /* body */
        pEll(0, by, brx, bry, C.fur);
        if (C.dog) {                                        /* a saddle patch over the back */
            g.globalAlpha = ga * 0.5; pEll(0, by + bry * 0.44, brx * 0.84, bry * 0.54, C.stripe, 0, 0); g.globalAlpha = ga;
        } else {
            pEll(0, by + bry * 0.24, brx * 0.7, bry * 0.56, C.light, 0, 0);
            g.lineWidth = 0.04; g.strokeStyle = C.stripe;
            for (i = 0; i < 3; i++) {
                var yy = by + bry * (0.56 - i * 0.4), hw = brx * (0.46 + i * 0.14);
                g.beginPath(); g.moveTo(-hw, yy - 0.025); g.quadraticCurveTo(0, yy + 0.05, hw, yy - 0.025); g.stroke();
            }
        }

        /* tail */
        if (C.dog) {
            pCurve(0, by + bry * 0.72, wag * 0.05, by + bry + 0.02, wag * 0.17, by + bry + 0.13, C.tail, 0.07);
        } else {
            /* it curls up on one side, so the head and both ears stay in view */
            pCurve(0, by + bry * 0.3, lerp(0.4, 0.1, sl) + sway * 0.05, lerp(by + 0.16, by - 0.2, sl),
                lerp(0.34, 0.1, sl) + sway * lerp(0.12, 0.06, up) + pet.lean * -0.4, lerp(by + 0.6 + up * 0.08, by - 0.42, sl), C.tail, 0.085);
        }

        /* sparkles while a star lasts */
        if (star > 0) {
            g.fillStyle = '#fff6b0'; g.strokeStyle = '#b07a00'; g.lineWidth = 0.018;
            for (i = 0; i < 5; i++) {
                var a = time * 3 + i * TAU / 5, rr = 0.07 + 0.03 * Math.sin(time * 9 + i * 2);
                starPath(g, Math.cos(a) * 0.5, 0.42 + Math.sin(a) * 0.42, rr, 4, 0.3, 0); g.fill(); g.stroke();
            }
        }
        g.restore();
    }
    function petSX() { return CX + (pet.x - camX) * S0; }
    function drawPetAll() {
        var sx = petSX(), s = S0, a = 1, sh = 1 - Math.min(1, pet.y) * 0.4;
        g.globalAlpha = ERAS[curEra].dark ? 0.6 : 0.4;
        g.drawImage(spot, sx - s * 0.95, GY - s * 0.36, s * 1.9, s * 0.72);
        g.globalAlpha = 0.3 * sh; g.fillStyle = '#000';
        g.beginPath(); g.ellipse(sx, GY + 1, s * 0.31 * sh, s * 0.085 * sh, 0, 0, TAU); g.fill();
        if (inv > 0 && star <= 0 && state === 'run') a = api.reducedMotion ? 0.6 : (Math.floor(inv * 10) % 2 ? 0.3 : 0.9);
        g.globalAlpha = a;
        drawPet(sx, GY - pet.y * s, s);
        g.globalAlpha = 1;
    }
