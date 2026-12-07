# Kampung Derby Soccer

[![Kampung Derby Soccer — make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Kampung Derby Soccer — rank](https://make.fun/badge/best-soccer-game-20261207-1600/iwankejar-ops/kampung-derby-soccer/rank.svg?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![Kampung Derby Soccer — reward](https://make.fun/badge/best-soccer-game-20261207-1600/iwankejar-ops/kampung-derby-soccer/reward.svg?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A 5v5 village-derby arcade soccer game, made for the
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600)
bounty on make.fun. **Singo Merah** (red, left goal) against **Garuda Biru**
(blue, right goal), two minutes on a striped village pitch at dusk — bamboo
fence, a bobbing crowd, mountains and lit houses behind the far touchline.

## Play

Serve it locally and open it in desktop Chrome — no build step, no network:

```sh
node serve.ts
# then open http://localhost:8080
```

- **Move:** WASD / arrow keys, or click anywhere on the pitch to run there
- **Shoot:** Space — aim at the far goal
- **Pass:** X — to the most open team-mate upfield
- **Sprint:** Shift — drains stamina, which refills when you ease off
- **Switch player:** Tab / Q — you always control the red player nearest the ball
- **Pause:** P or Esc — **Mute:** M

The team-mates and the opposition are AI: a keeper who reads the shot and
dives for the line, defenders who hunt the carrier and tackle, forwards who
dribble, pass when crowded and shoot in range. A goal stops play for a
celebration with confetti, then the team that conceded kicks off again.
When the clock runs out the full-time screen shows the result and your best
red score, saved in the browser.

## Files

- `game/index.html` — the page (1280×720 canvas, no external assets)
- `game/src/config.js` — pitch, teams, speeds, colours
- `game/src/random.js` — seeded random (mulberry32), for replays
- `game/src/world.js` — match state, ball physics, tackles, AI
- `game/src/render.js` — all the drawing: dusk backdrop, pitch, players, scoreboard
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — procedural WebAudio: kicks, whistles, goal cheers
- `game/src/shots.js` — the autopilot and the four deterministic shot presets
- `game/src/main.js` — boot, screens and the fixed-step loop
- `shots.json` — the four screenshots and the `?shot=` query that stages each
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (see `MAKEFUN_OUTPUT_DIR=out node main.ts`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Screenshots in `screenshots/` are real renders of this game's own code:
kick-off, mid-match, a goal celebration and full time, each staged with
`?shot=start|play|goal|end&seed=1`.

## License

MIT — see [LICENSE](LICENSE).
