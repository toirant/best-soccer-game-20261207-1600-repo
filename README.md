# Sunset Strikers — 5-a-side street soccer

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/toirant/best-soccer-game-20261207-1600-repo/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/toirant/best-soccer-game-20261207-1600-repo/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete, original 5-a-side soccer game that plays offline in a desktop browser from static files — no network requests, no libraries, no build step. Built for the [make.fun best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

**Sunset Strikers** (red) vs **Harbour Rovers** (blue), under the floodlights, in front of a crowd that jumps when a goal goes in. Two-minute matches, a scoreboard and a clock, and a match that ends with a full-time whistle and a result screen.

## Play it

Open `game/index.html` in desktop Chrome, or serve the `game/` folder with any static server. Everything it loads lives under `game/`.

| Key | Action |
| --- | --- |
| WASD / Arrow keys | Move your striker (number 9, gold ring) |
| Shift | Sprint (drains stamina, refills when you ease off) |
| X or left-click | Pass to a teammate (click picks the one nearest your cursor) |
| Hold Space, release | Charge and strike a shot — full power is wild |
| P | Pause |
| R | Play again after full time |
| M | Mute |

## What is in the game

- **A real match:** kickoff, a 2:00 clock that counts down, goals, a goal celebration with confetti and a rising crowd, and a full-time screen with the result and a rematch key.
- **Depth, not chasing:** teammates make support runs and offer passing lanes, defenders press the ball carrier, the keeper shuffles the line and dives at shots, and sprinting costs stamina — shaping a move beats chasing the ball.
- **Feel:** passes travel with a lead, shots rise and bend off-centre, the ball bounces off the posts, and the crowd noise swells on a goal. All sounds are synthesized in the browser with WebAudio; there are no audio files.
- **Look:** striped grass, chalked boxes and corner arcs, two goals with nets, readable red and blue kits with numbers, a scoreboard with the clock, and floodlit stands.

## Layout

- `game/index.html` — the page; loads the scripts below in order.
- `game/src/config.js` — pitch, teams, speeds, stamina and match length.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — synthesized whistle, kicks, passes and crowd.
- `game/src/physics.js` — ball movement, friction, post bounces, goal detection.
- `game/src/ai.js` — formations, pressing, support runs, keeper dives, passing and shooting decisions.
- `game/src/render.js` — pitch, goals, crowd, players, ball, scoreboard and overlays.
- `game/src/main.js` — game loop, match phases, player control, demo states.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game's own code: kickoff, open play, a goal celebration, and full time.

## Screenshots

![Kickoff](screenshots/1-cover.jpg)
![Open play](screenshots/2-play.jpg)
![Goal](screenshots/3-goal.jpg)
![Full time](screenshots/4-end.jpg)

## License

MIT — see [LICENSE](LICENSE).
