# Eras Run, in parts

Eras Run is one game, kept here as numbered parts of **one** script. `layouts/_default/arcade.html` joins every
`*.js` file of this folder in name order into `js/games/eras-run.js`, so visitors still get a single file. The parts
are not scripts of their own: they share one scope (the game function that starts in `00-setup.js` and ends in
`90-input-loop.js`).

An endless three-lane runner down a stadium catwalk, seen from behind the pet (cat, or dog in dog mode). The run
crosses twelve eras in order and starts again, faster. Fan game: album titles as plain text and own drawings only
(no lyrics, no likeness, no logos, no name of the artist in the game).

| Part | What is in it |
|---|---|
| `00-setup.js` | header comment (the game and its projection), styles, the difficulty table `LV`, constants, the table of the twelve eras `ERAS` (colours, floor pattern, motif), the pet's colours from the look, page, state, `fit` |
| `10-sprites-a.js` | the drawing kit for hazard sprites, `makeSprite` (adds the edge around a sprite), the hazards of eras 1 to 6 |
| `15-sprites-b.js` | the hazards of eras 7 to 12, the star, the follow spot |
| `20-backdrop.js` | the backdrop of each era (sky, motif, stands), the spotlights, where the crowd's wristband lights stand |
| `30-track.js` | the generator: rows of hazards and the fairness rules, bead lines and arcs, the star, era gates |
| `40-pet.js` | the pet seen from behind (running, jumping, sliding, leaning), cat and dog |
| `50-rules.js` | particles and floating texts, jump, slide and lane change, beads and bracelets, hits, the end, `update` |
| `60-draw.js` | the floor, the crowd lights, the catwalk and its patterns, hazards, beads, star and gate, effects, `draw` |
| `70-hud.js` | the HUD band (lives, bead string, multiplier, bracelets, era), the era banner, the bracelet that flies up |
| `90-input-loop.js` | swipes, taps and keys, the loop, the start, and the end of the game function |

Each era paints three hazard sprites (`PAINT[n].low`, `.block`, `.high`): a low one to jump, a lane blocker, a bar
across the catwalk to slide under. To change how an era looks, edit its row in `ERAS` and its entry in `PAINT`.

To find something, search this folder (`grep -n name assets/js/games/eras-run/*.js`) and read only that part.
Check the syntax of the whole, joined:

```bash
cat assets/js/games/eras-run/*.js | node --check -
```

A new part gets a number that puts it in the right place. Keep each part under about 650 lines.
