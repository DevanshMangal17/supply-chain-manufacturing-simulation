# Plant Manager Simulator

A turn-based operations game set in Plant 7, a fictional specialty powder plant. You run one department for 15 to 30 days. Your calls move through the other six.

## Run it

Play it at https://devanshmangal17.github.io/supply-chain-manufacturing-simulation/plant-manager/

To run it locally, with Node 20.19 or newer:

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # writes a single self-contained dist/index.html
npm test          # 13 engine checks
npm run balance   # scripted players across all roles
npm run reference # rebuilds docs/REFERENCE.md from the engine tables
```

## A day

1. **Huddle.** Read yesterday's changes and pick one of three stances. The stances depend on the plant's constraint.
2. **Decide.** Answer role dilemmas and shock events. Hover or tap an option to preview who it helps or hurts. Adjust three standing settings.
3. **Board.** On day 4 and every sixth day after, pitch one CapEx project.
4. **Run.** Three shifts play out on the floor.
5. **Close.** Cash waterfall, orders, stock and compliance settle.

You win with a final plant score of 75 or more. The run ends early if cash reaches zero, compliance falls below 20, or five-day OTIF falls below 50%.

## Code map

| Path | Holds |
|---|---|
| `src/sim/config.js` | Parameters, score weights, failure limits |
| `src/sim/causal.js` | Cross-department weights used by the stages, the web and the matrix |
| `src/sim/stages/index.js` | Nine plant stages, from receiving to replenishment |
| `src/sim/engine.js` | Day advance, option effects, previews |
| `src/sim/content/` | 56 role cards, 8 shared cards, 12 shocks, huddle stances, CapEx |
| `src/sim/butterfly.js` | Counterfactual replays behind the end-of-run log |
| `src/state/gameReducer.js` | Pure game reducer, one handler group per phase |
| `src/state/uiReducer.js` | View state only |
| `src/components/` | Plant floor, dependency web, panels, drawer, report |
| `scripts/` | Checks, scripted players, reference generator |

The engine uses no clock and no `Math.random`. Each random draw is keyed by seed, day and stream, so the same seed and choices always give the same run.

To add a dilemma, copy a `C(...)` entry in `src/sim/content/`, keep three options, and run `npm test`.
