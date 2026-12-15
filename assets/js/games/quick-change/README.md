# Quick Change

A backstage dress-up game: the sign names the next era, the rack shows outfit pieces, and the pet must wear the three
pieces of that era (head, body and one extra) before the bar runs out. Then the curtain opens. The files here are
joined in name order into one script (one shared scope: the game function opens in `00-setup.js` and closes in
`90-loop.js`). Check the whole with `cat assets/js/games/quick-change/*.js | node --check -`.

| Part | What is in it |
|---|---|
| `00-setup.js` | Header, styles, the difficulty table `LV`, the score constants, the twelve eras (name, colours, near colours), the page elements and the hint, all state, small helpers (colours, shuffle, off screen sheets) |
| `10-pet.js` | Drawing helpers (paths, stars, hearts, flowers, feathers...) and the pet: the corner pet's standing pose drawn in the canvas with the look's colours, cat or dog, with the worn pieces in the right layers (`drawPet`) |
| `20-pieces.js` | The 36 outfit pieces, three per era: one drawing function each, used for the card and on the pet. Shared shapes: `band`, `torso`, `boot`, `fringe`, `braid` |
| `30-stage.js` | Layout (`fit`), the sheets drawn once per era (open stage, curtain, frame with the sign and the backstage room, crowd), confetti and pop-up words, the stage with the pet's walk, the bar, the pet at its mirror, lives, streak and the three slots |
| `40-rack.js` | The cards: grid, card pictures, the rolling rack, hit test, drawing (deal, flip, shake, fly to the pet), the mix twist, keyboard focus |
| `50-rounds.js` | The rules: era order, time per change, decoys, the deal and its twists, picking, the end of a change (score, or pieces thrown on when too late), the show (curtain, walk, pose, next change), game over |
| `90-loop.js` | Input (pointer, number keys, arrows and Enter), the frame loop, the start |

## Rules in short

- Score per change made in time: `(100 + round(100 x time left / time given)) x streak`. The streak is the number of
  perfect changes in a row (no wrong pick), from x1 up to x5. A wrong pick costs time and puts the streak back to x1.
- Too late: the curtain opens anyway, pieces of other eras are thrown on, a life is lost. Three lives.
- Eras come in a shuffled order, all twelve before any comes again.
- Twists come in one at a time (see `flip`, `mix`, `roll` in `LV`): a face down card, the cards changing places once,
  the rack rolling sideways. Every change can be solved: exactly one card per slot is right, and a face down card
  turns over at the first tap without a penalty.

## Adding or changing a piece

Each era needs the slots `head`, `body` and `extra`. A piece is `piece(era, slot, at, box, draw)`: `at` says where it
is drawn on the pet (`head`, `body`, `feet`, `paw`, `neck`, `side`), `box` are its bounds for the card. Drawings are
our own: an era is told by its colour and a simple motif, never by a copy of a real costume. No lyrics, no likeness.
