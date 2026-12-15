# Getaway Car, in parts

One game, kept as numbered parts of **one** script. `layouts/_default/arcade.html` joins every `*.js` file of this
folder in name order into `js/games/getaway-car.js`. The parts are not scripts of their own: they share the scope of
the game function that opens in `00-setup.js` and closes in `90-loop.js`.

A top-down night drive: the visitor's pet (cat, or dog in dog mode) drives an open-top car out of the city, over the
long bridge and along the coast to the border, with paparazzi behind. The car accelerates by itself, the player steers
and can brake. Hard turns slide, a held slide gives a boost. A full film strip (the exposure meter) means caught.

| Part | What is in it |
|---|---|
| `00-setup.js` | header comment (the whole game described), `Arcade.register`, styles, the difficulty table `LV`, driving and score constants (`PTS`), the pet's colours `C`, the seeded random numbers `rng()`, small helpers, the canvas and the hint, `sprite()` and path helpers |
| `10-road.js` | the road: `buildRoad()` (a seeded list of straights, bends, chicanes and sharp corners per sector, sampled into arrays), `road(y)` (centre, slope, width at a distance), sector limits `S1`, `S2`, `GATE`; `placeThings()`: stars, sunglasses, bolts, parked cars, cones, boards, rocks (`objs`) |
| `20-sprites.js` | sprites drawn once: the getaway car, traffic cars, scooters, the press van, cone, board, rocks, pickups, light pools, headlight cones, the camera flash, sparkles |
| `30-scenery.js` | textures (`tile()`), houses, neon signs, pines, boat, bridge tower, border post, lighthouse, the coast's colours from night to sunrise (`DAWN`), `buildScenery()` (the lists `deco`, `lit`, `over`, `piers`) |
| `40-world.js` | the camera transform and what is visible (`setView()`), the road as shapes (`ribbon()`, `along()`), the three sector drawings (`drawCity`, `drawBridge`, `drawCoast`), light pools, scenery, what stands above the road (lamps, neon, bridge beams and cables, the border gate, the lighthouse beam) |
| `50-car.js` | effect pools (particles, floating words, tyre marks), the car's physics (`driveCar()`: steering, slide, boost, walls), `scoreNow()`, touching things (`touch()`, `hitThings()`: pickups, bumps, near misses) |
| `60-chase.js` | bridge traffic (`driveTraffic()`: rows that always leave a lane free), the paparazzi (`driveCrew()`: hunt and rest rounds, sideways placing, camera flashes), the exposure meter, `slipNearest()`, `loseSight()` |
| `70-draw.js` | tyre marks, things, headlights, the pet at the wheel (`drawPet()`, cat or dog), vehicles, particles, the display (`drawHud()`: way to the border, film strip, clock, floating words), `draw()` |
| `90-loop.js` | controls (keys, touch halves), the two endings (`reachBorder()`, `finish()` with `api.end`), `update()`, the camera, `fit()`, `pace()` (a lower pixel ratio on a phone that cannot keep up), the start, and the end of the game function |

Check the syntax of the whole, joined:

```bash
cat assets/js/games/getaway-car/*.js | node --check -
```

## Score

Distance (3000 for the whole way) + 20 a star + 100 for sunglasses or a bolt + 30 a second of sliding (up to 60 s)
+ 60 a near miss (up to 30) + the finish bonus (6000: a third for arriving, the rest shrinks with the time over
`par` and with the exposure taken). The numbers are `PTS` in `00-setup.js`. The road and the things on it are the
same every run (seeded per difficulty), so the highest possible score per difficulty is fixed: 16460 easy, 18840
normal, 21120 hard (all stars and items, both caps reached, the full bonus).
