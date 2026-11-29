# TumbleYard — Physics Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/4Quaranz/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/4Quaranz/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

A complete, original physics sandbox game that plays offline in a desktop browser from its own files — no network request, keyboard and mouse. Built for make.fun's **best-physics-sandbox-game-20261129-0300** bounty ($100, top 50 share the prize).

## Play it

Serve `game/` with any static server and open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

## How to play

- **Build toolbar (left):** ball, box, plank, wheel, spring, balloon, bomb, rope, anchor, grab, erase. Drag parts from the toolbar into the arena, or click a tool then click the arena.
- **Grab and throw:** drag any part to fling it. Right-click erases. Mouse wheel zooms.
- **Gravity & wind sliders** change the simulation live. Space pauses.
- **Three challenges:** 🌉 Bridge the Gap (span the chasm so the test ball rolls across), 🗼 Tallest Tower (stack parts as high as you can), 🎯 Knock Down the Tower (topple all six target crates).

## How it works

A small verlet physics engine written for this game (`game/src/physics.js`): particles joined by rigid sticks and elastic springs, with gravity, wind, buoyancy for balloons, and explosions. Bodies are split by job across files — `parts.js` (factories), `challenges.js` (goals + demo scenes), `render.js` (canvas drawing), `input.js` (pointer tools), `audio.js` (synthesized WebAudio blips, no audio files), `main.js` (loop + UI).

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/` — the playable game as static files (`index.html` + `src/*.js`, `style.css`).
- `screenshots/` — 3 real renders of the game's own code in a browser (cover first).
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `shots.json` — which `?shot=` scene each screenshot was taken from.

## License

MIT — see [LICENSE](LICENSE).
