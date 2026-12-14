# fishing-game-20261213

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/leijiaoyang/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/leijiaoyang/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**The Gloaming Catch** — a complete original fishing game that plays offline in a desktop browser. One day on the lake, 06:00 to 20:30, across three spots (Reed Shallows, Stone Pier, Lantern Hole) whose fish keep their own hours.

- **Aim and cast**: move the mouse (or ← →) to a golden feeding ring, hold Space to charge, release inside the gold zone for a perfect cast — bites come sooner and rarer fish take notice.
- **Read the bite**: nibbles are the tell, not the bite. Tap-tap means small and eager, a slow sink means heavy, a sideways skitter means fast, near-stillness means shy. Strike only when the **!** shows, and strike fast for a perfect hook.
- **Play the fish**: hold to reel, ease off through telegraphed runs, lean ← → against them. Green tension is control; red builds strain, and strain snaps twine.
- **Land the day**: 8 original species with their own art, tells and favourite hours; a catch log and species journal; three daily commissions to win the day; and a tackle stall where rods, line, lantern, creel and bait all change how the next cast fishes.
- Code-drawn canvas art, synthesised WebAudio sound and music, keyboard + mouse, pause/help/journal/shop panels, no external assets and no network requests.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Any static HTTP server pointed at `game/` works too. Screenshot scenes: `?shot=fight|bite|catch|shop&seed=1`.

## Layout

- `game/` — the game itself: `index.html` plus ES modules in `game/src/` (`config.js` data tables, `world.js` rules, `render.js` scene/HUD, `panels.js` overlays, `fish-art.js` species painting, `audio.js` synthesised sound, `shots.js` screenshot scenes, `main.js` input/loop).
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, unchanged).
- `screenshots/` — four real renders of the game (fight, bite, catch card, tackle stall).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
