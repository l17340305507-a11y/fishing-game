# Lanternmere — a day on the water

[![Make the best fishing game on make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![Rank](https://make.fun/badge/best-fishing-game-20261213-1200/l17340305507-a11y/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![Reward](https://make.fun/badge/best-fishing-game-20261213-1200/l17340305507-a11y/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An original fishing game for the [make.fun "best fishing game" bounty](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200). One lake, one day (06:00–20:00), twelve species, and a line you must not snap.

![Lanternmere at golden hour](screenshots/1-cover.jpg)

## How to play

- **Cast** — aim with the mouse or `A`/`D`; hold `SPACE` or the mouse to charge, release to cast. Near / mid / far rings hold different fish, and better rods reach farther.
- **Bite** — nibbles tease (the bobber dips a little); the real bite is the plunge with a red `!`. Press fast to set the hook; press early and you spook it.
- **Fight** — hold to reel, but when the fish telegraphs a run, let go: reeling through a run spikes line tension until it snaps. Steer with `A`/`D`, leaning the rod with the fish to bleed off tension. Watch the tension bar, the distance, and the fish's stamina.
- **Day** — the clock runs 06:00–20:00 and the sky, sun and water follow it. Rain wakes the fish, wind bends casts, dawn and dusk feed the rare ones. At 20:00 the settlement panel grades the day (S/A/B/C/D) and shows what it was worth.
- **Spots & gear** — every catch pays coins at once. Spend them in the shop (`B`) on rod, line, bait and boat; the boat unlocks Reed Shallows (`2`) and Lantern Deep (`3`), where the Pearl Sturgeon and Old Lantern live. The log (`L`) tracks today's creel and the species collection.
- **Keys** — `1/2/3` spots · `L` log · `B` shop · `H` help · `P`/`Esc` pause · `M` mute · `Enter` closes panels.

Everything is procedural: canvas-painted scenery and fish (each species has its own palette and pattern — bars, spots, scales, koi patches, sturgeon armor, a lit lantern), and WebAudio-synthesized sound (cast whoosh, splash, bite alarm, reel clicks, catch chime, lapping water). No images, no audio files, no network requests.

## Run it

Static files, no build step, works offline. Serve the `game/` folder with any static server, e.g.:

```sh
node serve.ts            # then open http://localhost:8080
```

Requires a desktop browser with keyboard and mouse. Node 22+ for `serve.ts` / `main.ts`.

## Layout

- `game/index.html` — the page (canvas + module entry)
- `game/src/config.js` — spots, species, gear, weather, day clock data
- `game/src/state.js` — game state, economy, bite tables, day grading (pure, Node-testable)
- `game/src/fishing.js` — cast / wait / bite / fight rules (tension, surges, steering)
- `game/src/scenery.js` — procedural sky, hills, water, dock, angler, rod and line
- `game/src/fish-art.js` — procedural fish portraits by palette and pattern
- `game/src/hud.js` — top bar, tension bar, catch card, log / shop / help / day-end panels
- `game/src/input.js` — keyboard + mouse intentions and button hit-tests
- `game/src/audio.js` — WebAudio-synthesized sound and ambience
- `game/src/shots.js` — `?shot=cover|fight|log|shop` screenshot scenes (real game states)
- `game/src/main.js` — glue: canvas sizing, frame loop, events → sound/splashes
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — tiny local static server · `shots.json` — screenshot scene list
- `screenshots/` — 4 real renders of the game (cover first)

## License

MIT — see [LICENSE](LICENSE).
