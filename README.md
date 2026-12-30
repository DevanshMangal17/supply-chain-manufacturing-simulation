# Games

Browser games by Devansh Mangal. No installs and no sign-ups.

**Play:** https://devanshmangal17.github.io/supply-chain-manufacturing-simulation/

| Game | About | Play | Source |
|---|---|---|---|
| Plant Manager Simulator | Run one department of a powder plant for 15 to 30 days and see each decision ripple through six others | [Open](https://devanshmangal17.github.io/supply-chain-manufacturing-simulation/plant-manager/) | [`plant-manager/`](plant-manager/) |
| Apex Lane | Neon top-down highway racer: dodge traffic, grab nitro, chase your best score (keyboard or touch) | [Open](https://devanshmangal17.github.io/supply-chain-manufacturing-simulation/apex-lane/) | [`apex-lane/`](apex-lane/) |

## Add a game

1. Put it in its own folder. It needs a `package.json` whose `npm run build` writes to `dist/` with relative asset paths.
2. Add its folder name to `GAMES` in `.github/workflows/deploy-pages.yml`.
3. Add a card to `site/index.html` and a row to the table above.

Every push to `main` rebuilds and publishes the site.
