# FLOODLINE: 9 sorties, 18 stages, 3 flood fronts, 18 refits, 20 feats — flying medicine and sandbags to the Miren Delta towns ahead of the rising water

![make.fun competition](https://make.fun/badge/best-flight-game-20261220-1200.svg)
![rank](https://make.fun/badge/best-flight-game-20261220-1200/AstraNex325/floodline-flight-game/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261220-1200/AstraNex325/floodline-flight-game/reward.svg)

An entry for the [make.fun](https://make.fun) best flight game competition
(`best-flight-game-20261220-1200`).

You fly an amphibian relief aircraft out of Port Sella, carrying medicine
crates, sandbag pallets and mail sacks to the eleven towns of the Miren Delta.
Three named flood fronts — the Kessa River surge, the Miren main channel and
the Salt tide push — advance across the season map sortie by sortie, closing
delta airstrips behind them. From sortie 4 the tide surge arrives while you are
en route: the destination strip drowns under you, and you must choose, with
both prices on screen — **land on the floodwater** beside the town (full cargo
delivered, debris in the water can tear the hull) or **divert to high ground**
at High Kestrel (safe strip, partial credit, the town evacuates without its
medicine).

## The systems

- **9 sorties × 2 stages** — fly the cargo out, then bring her home.
- **3 flood fronts** closing strips (OPEN / AT RISK / CLOSED on the season map),
  with a tide gauge, evacuation percentages and a priced divert decision.
- **Cargo manifest** — medicine, sandbags and mail weighed against fuel,
  water-takeoff run and climb.
- **Fuel plan** — out leg, home leg and a divert reserve, planned before takeoff.
- **Per-part damage** — hull, propeller, engine, both wings, tail and floats.
- **18 refits** bought with relief credits between sorties.
- **Landing grades** for strip and floodwater arrivals alike, a **flight
  recorder** altitude trace at every debrief, and a **career log** with
  **20 feats** across the season.
- Three amphibian aircraft (Sella Heron, Kessa Otter, Veyra Swift) with
  distinct cargo, speed and hull trade-offs.

## Controls

- **Enter** — take off / next sortie · **C** — change aircraft
- **A/D or ←/→** — turn · **W/S or ↑/↓** — climb and descend · mouse also steers
- **Shift / Ctrl** — throttle · **Space** — drop cargo over the ring
- **1 / 2** — answer the flood decision · **1–6** in debrief buy refits, **R** repairs

## Running it

Static files, no build step, no network: open `game/index.html` in a desktop
browser, or serve it locally with `node serve.ts` and visit
http://localhost:8080. Progress persists in `localStorage`. All art and sound
are generated in code (canvas + synthesized WebAudio); there are no external
assets.

MIT licensed — see `LICENSE`.
