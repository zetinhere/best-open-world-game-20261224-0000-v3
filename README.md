# Neon Harbor — Festival of Lights

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/zetinhere/best-open-world-game-20261224-0000-v3/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/zetinhere/best-open-world-game-20261224-0000-v3/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

An open-world neon port-city game built for the
[make.fun best open world game](https://make.fun/c/best-open-world-game-20261224-0000)
bounty. It plays offline in a desktop browser from its own files — no build
step, no network, no assets: every building, sign, scooter, raindrop and note
of synth pad is code.

## Festival night

Neon Harbor is one rain-slick city of six districts — Station Quarter,
Lantern Market, Glass Gardens, Skyline Heights, the harbor itself and
Lighthouse Pier — joined by a grid of neon avenues with live traffic, taxis,
pedestrians and eight named locals. You are the courier of light, arrived by
train on the one night the festival circuit has gone dark.

Stationmaster Mina sends you across the whole city: **photograph** the Old
Market, the Botanical Dome and the Harbor Wheel; **recover five lantern
batteries** scattered through the districts; return to Juno for the festival
key; **race a six-gate checkpoint ring** on your pink scooter against the
clock; then stand at the base of the **Aurora Tower**, hold the circuit
closed, and watch fireworks answer from the lighthouse. A gold navigation
route, minimap and full city map (M) keep every leg readable, 24 neon stars
hide along the avenues, and rain comes and goes over a slow dusk-to-dawn
cycle while synthesized WebAudio carries rain, scooter hum, shutter clicks,
traffic horns and festival chimes.

## Controls

| Key | Action |
|---|---|
| W A S D / arrows | walk / ride (Shift to run / boost) |
| F | ride your scooter / park and hop off |
| E | talk to locals, advance dialog, hold to light the Tower |
| C or click | photograph a landmark |
| M | full city map |
| P / Esc | pause |

## Run it

Serve `game/` with any static server, or from this repository:

```sh
node serve.ts        # http://localhost:8080
```

Hand-in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/world.js` — districts, landmarks, locals, quest anchors, city generator
- `game/src/render.js` — extruded neon buildings, landmarks, people, scooter, traffic, rain
- `game/src/map.js` — full city map and minimap, drawn from the same data
- `game/src/audio.js` — synthesized rain, engine, shutter, horns and chimes
- `game/src/main.js` — state, movement, traffic, quest chain, HUD, overlays
- `main.ts` / `serve.ts` — hand-in and local server (Node 22, stdlib only)
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged
- `screenshots/` — real renders of the game (`?shot=cover|map|market|festival`)

MIT licensed; see `LICENSE`.
