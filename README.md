# Triple T at the Dog Park

An endless cartoon boss fight for phones held sideways. Triple T is a small wooden log with a bat. Sebastian is an enormous dog with an underbite. Cookie has terrible breath and Peanut has a terrible bark.

## How to play

| | Phone | Keyboard |
|---|---|---|
| Run | D-pad, bottom right | Arrow keys, or A and D |
| Jump (again in the air for a double jump) | Green JUMP button, bottom left | Space, Up or W |
| Swing the bat | Orange SWING button, next to JUMP | X, Z, J or Shift |
| Pause | Top right button | P or Esc |

- You have 3 hearts, and only the dogs can take them. Every second you last is worth 10 points.
- When Sebastian picks a spot, a ring on the ground turns red. Get out of it.
- Hydrants and hurdles block the way, so jump over them. Tennis balls, frisbees, sprinklers and dog mess trip you up. Bat a ball or frisbee away for 25 points.
- Bonk a dog to stop it, score points and fill the heart meter. At 100% you get a heart back.
- High scores are saved on the device you play on. They are not shared between players.

## Put it online with GitHub Pages

1. On GitHub, open this repository and go to **Settings**, then **Pages**.
2. Under **Source** pick **Deploy from a branch**, choose `main` and `/ (root)`, and press **Save**.
3. After a minute or so the page shows your link.

There is nothing to install or build. To play on your own computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

## Change how it plays

Every number that matters (running speed, how much warning a bite gives, how often dogs and obstacles appear, points, hearts) is in the `TUNE` list at the top of `js/world.js`. After a change, `node test/bots.js` plays hundreds of quick games and prints how long different kinds of players last.

## What is where

| | |
|---|---|
| `js/world.js` | The rules of the game |
| `js/game.js` | Screens, controls and high scores |
| `js/render.js`, `js/scene.js` | Drawing the park, the warnings and the effects |
| `js/art-*.js`, `js/ink.js` | The characters and the hand-inked look |
| `js/intro.js` | The short film before each round |
| `js/audio.js`, `audio/` | Music and sound effects |
| `tools/make_audio.py` | Rebuilds the music and sounds |

See [CREDITS.md](CREDITS.md) for the sounds and fonts.
