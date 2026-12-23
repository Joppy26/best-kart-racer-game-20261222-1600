# Aurora Drift GP - Neon Fjord Kart Cup

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Joppy26/best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Joppy26/best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A complete 8-kart racer under the northern lights. You are Fenn the fox, starting
8th on the grid of a snow-lined fjord circuit, with 3 laps to fight past seven
animal rivals - Mira the owl, Bruno the bear, Pip the penguin, Zara the cat,
Otto the otter, Luna the rabbit and Koda the wolf. Drift the lantern-lit esses
for mini-turbos, grab item boxes, dodge banana peels, and cross the checkered
arch first for the Aurora Cup.

Built with plain canvas and WebAudio: no libraries, no network, static files only.
The road is a segment-based pseudo-3D renderer with curves and hills, aurora
ribbons, snow mountains, pine forests, glowing lanterns, festival arches,
snowmen, cabins and falling snow.

## Modes

- **Cruise Cup** - friendly rivals, learn the fjord.
- **Grand Prix** - full-speed rivals, a real fight for 1st.

Pick with `1` / `2` or the arrow keys on the title screen, then press Enter.

## Items

Drive through the glowing `?` boxes for a roulette. Odds favour defence when
you lead and comebacks when you trail. Rivals pick up and fire items too.

- **Turbo** - a burst of flame-boosted speed.
- **Shield** - a bubble that eats one hit.
- **Banana** - drop a peel behind you; anyone who hits it spins out.
- **Spark Orb** - a homing shot that spins the racer ahead.

Green boost pads on the road give a free surge. Drifting charges coloured
sparks: release for a mini-turbo, hold longer for a super mini-turbo.

## Controls

| Input | Action |
| --- | --- |
| W / Up | Accelerate |
| S / Down | Brake, then reverse |
| A D / Left Right | Steer |
| Shift / Space (while steering) | Drift, release for mini-turbo |
| E / mouse click | Use item |
| Enter / click | Start race |
| P / Esc | Pause |
| R | Restart / race again |
| M | Mute |

## Run it

```sh
node serve.ts
```

Then open the local address it prints (http://localhost:8080). Or serve the
`game/` folder with any static file server. Screenshots are staged scenes the
game renders itself, for example `index.html?shot=cover&seed=7`
(also `grid`, `item`, `finish`).

## Screenshots

- `screenshots/1-cover.jpg` - lap 2, running 3rd, drifting past the item boxes.
- `screenshots/2-grid.jpg` - all 8 karts on the grid under the arch, countdown lights lit.
- `screenshots/3-item.jpg` - shield bubble up, spark orb flying, rival spinning on a peel.
- `screenshots/4-finish.jpg` - crossing first, confetti, full results table.

## Layout

- `game/index.html` - the page and canvas.
- `game/src/config.js` - every tuning number in one place.
- `game/src/random.js` - seeded random for deterministic scenes.
- `game/src/track.js` - builds the Aurora Fjord circuit, scenery and minimap outline.
- `game/src/karts.js` - the eight racers and the vector kart sprite.
- `game/src/ai.js` - rival racing lines, rubber-banding and item brains.
- `game/src/items.js` - item boxes, roulette odds and item effects.
- `game/src/physics.js` - player driving feel, drift and kart bumping.
- `game/src/render-road.js` - aurora sky, segment road and roadside sprites.
- `game/src/render-hud.js` - lap counter, position tower, minimap and screens.
- `game/src/audio.js` - generated engine, jingles and music loop.
- `game/src/shots.js` - deterministic staged screenshot scenes.
- `game/src/main.js` - game state, input and the race loop.
- `main.ts`, `serve.ts`, `vendor/` - the make.fun kit harness, unchanged.
