# PRO CAREER — 2D football career simulator

Browser version of the game (plain HTML/CSS/JS, no build step). Version 15.9.

## Features

- 14 leagues, real 2026 squads, historical 2007/08 squads and club badges.
- Living world: real transfer windows from 2007/08 to 2025/26, generated windows
  after that; players age, move clubs and retire.
- Career from academy to the top: the player starts at 65 OVR with a 99 ceiling
  and can win the league, domestic cup, Champions League, Club World Cup,
  Euro and the World Cup.
- Champions League: 36-team league phase, playoff, two-leg knockout and final.
- Europa League and Conference League: 32-team knockout brackets.
- League, cup and European matches are played on different days of the week:
  the league round is on Saturday, the domestic cup on Tuesday, European
  matches on Wednesday/Thursday.
- Champions League form system: a 0–100 form index affects results, home
  advantage, penalty shootouts and the final.
- Realistic scoring: about 3 goals per match on average, a top club beats
  mid-table sides 3–4:0 and no match ends with more than 6 goals in total.
- Playing for a club gives it a small edge (slightly better trophy chances).
- Coach career after retirement: club choice, tactics, league, reputation,
  offers and firing.

## Run locally

Open `index.html` in a browser, or serve this folder with any static server.

## GitHub Pages

1. Create a public repository (for example `pro-career`).
2. Upload the **contents** of this folder so that `index.html` is in the
   repository root. Keep the `fonts/` and `badges/` folders and `.nojekyll`.
3. Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.
4. Wait 1–2 minutes.

Expected URL:

```
https://ret76152-glitch.github.io/pro-career/
```

If the repository has a different name, the URL ends with that name instead.

## Important for the repository

- Do not upload the APK to GitHub Pages — it is installed on Android separately.
- Keep `.nojekyll`, otherwise GitHub Pages may skip files.
- `transfers.js` must stay next to `data.js` and `engine.js`.
- Do not mix the 3D game files (`game.js`, `three.min.js`) into this repository.
