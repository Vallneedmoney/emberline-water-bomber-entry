# EMBERLINE — water-bomber flight sim

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Vallneedmoney/emberline-water-bomber-entry/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Vallneedmoney/emberline-water-bomber-entry/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A flight game built for the [make.fun](https://make.fun) bounty "Make the best flight game".

Fly a twin-prop water-bomber over a pine-ridge valley that is burning in
four places at once. **12 sorties, 36 stages, 4 fire fronts, 3 bombers,
16 refits, 24 feats, 6 lakes.** Every sortie is a decision: scoop low and
slow over a lake (too fast tears the probes), carry the load through smoke
that eats your hull, drop on the hottest cells before the fire regrows,
watch fuel and the town clock, then land slow on Pinefall Strip 09.
Credits buy bigger bombers and refits — tank baffles, foam injectors, heat
shields, thermal sights — and the career log keeps every feat and flight
recorder trace.

## Controls

- Arrow keys / A,D — pitch and bank (mouse drag also steers)
- W / S — throttle
- SPACE — drop the water load
- P pause · R restart sortie · M mute · L career log · Enter launch

## Run

Static files, no build, no network: open `game/index.html` in a desktop
browser, or serve the folder. `?auto=win` / `?auto=crash` fly the built-in
autopilot through the real simulation; `?shot=cover|scoop|hangar|debrief`
freeze the states used for the entry screenshots.

Entry program: `node main.ts` copies `game/` + `screenshots/` to `/output`
and writes the dossier (locally: `MAKEFUN_OUTPUT_DIR=out node main.ts`).
