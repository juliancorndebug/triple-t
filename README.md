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
- On an iPhone, swipe up when the game asks, to hide the browser bar. For full screen every time, tap Share, then Add to Home Screen, and play from the icon.
- Every 10,000 points the whole pack attacks at once: a stink ball that Peanut barks back, a bark followed by a bite, a group howl from 20,000 and a dogpile from 30,000. Bonk every dog enough times to win 2,500 points and all your hearts. Each fight is faster than the last, bonks give back fewer hearts after 10,000, and none from 30,000.
- In between there are two mini fights against one dog each: at 5,000 and 7,500, then at 15,000 and 17,500, and so on. Winning gives 500 points and a heart. There is none at 12,500, because the prize for beating the pack carries you past it.
- High scores are saved on the device you play on. With the shared leaderboard set up, there is also a top ten for everyone. Both lists show each name once, with its best score.

## Put it online with GitHub Pages

1. On GitHub, open this repository and go to **Settings**, then **Pages**.
2. Under **Source** pick **Deploy from a branch**, choose `main` and `/ (root)`, and press **Save**.
3. After a minute or so the page shows your link.

There is nothing to install or build. To play on your own computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

## The shared leaderboard

It uses a free [Firebase](https://console.firebase.google.com) Realtime Database.

1. Create a Firebase project, then a Realtime Database in **locked mode**.
2. Open its **Rules** tab, replace everything with the contents of `leaderboard/rules.json`, and press **Publish**.
3. Copy the database's web address from the **Data** tab into `js/config.js`.

The rules let anyone add a believable score and read the top ten. Nobody can change or delete one, except you: to remove a score, hover over it in the **Data** tab and press the delete button. `test/leaderboard.js` checks all this. To switch the leaderboard off, empty the address in `js/config.js`.

## Change how it plays

Every number that matters (running speed, how much warning a bite gives, how often dogs and obstacles appear, points, hearts) is in the `TUNE` list at the top of `js/world.js`. After a change, `node test/bots.js` plays hundreds of quick games and prints how long different kinds of players last. Two handy ones: `speed` slows down or speeds up everything at once, and `arrive` sets when each obstacle first turns up. `ZOOM` just above it sets how far back the camera sits.

The boss fights have their own list, `PACK`, at the top of `js/pack.js`: when they come, how many bonks each dog takes, how fast they are and which moves they know. `node test/bots.js pack` shows how often test players win, and `node test/bots.js pack 20000` does it for one fight.

## What is where

| | |
|---|---|
| `js/world.js` | The rules of the game |
| `js/pack.js`, `js/pack-art.js` | The boss fights: their rules, and how they look |
| `js/game.js` | Screens, controls and high scores |
| `js/titles.js` | The titles you earn, from Chew Toy to The Golden Log |
| `js/render.js`, `js/scene.js` | Drawing the park, the warnings and the effects |
| `js/art-*.js`, `js/ink.js` | The characters and the hand-inked look |
| `js/intro.js` | The short film before each round |
| `js/online.js`, `js/config.js` | The shared leaderboard |
| `js/audio.js`, `audio/` | Music and sound effects |
| `tools/make_audio.py` | Rebuilds the music and sounds |

See [CREDITS.md](CREDITS.md) for the sounds and fonts.
