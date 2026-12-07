# Kickoff Clash — 5v5 Soccer

![competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![rank](https://make.fun/badge/best-soccer-game-20261207-1600/neverloss682-design/soccer-game-20261207/rank.svg)
![reward](https://make.fun/badge/best-soccer-game-20261207-1600/neverloss682-design/soccer-game-20261207/reward.svg)

A complete 5-a-side soccer game that runs offline in a desktop browser from
static files — a make.fun bounty entry for "Make the best soccer game".

**The match:** Reds vs Blues, 2 minutes on the clock, kickoff, goals, and a
full-time whistle with a win / draw / lose result. You control the Red
nearest the ball (auto-switch); your teammates hold shape and make runs,
opponents press and tackle, and each goalkeeper shuffles the line and dives
at shots. A goal brings a big **GOOOL!** banner and a roaring crowd.

**How to play**

- **WASD / Arrow keys** — move your highlighted player
- **J or X** — pass to a teammate (the ball travels to their run)
- **Hold K or Z, release** — charge a shot and shoot at goal (aim up/down)
- **Hold Shift** — sprint (drains stamina, shown bottom-left)
- **Click** — pass toward the click point
- **Enter** — kick off · **R** — play again after full time · **M** — mute

**Depth:** passing rewards shaping a move, sprinting costs stamina, the
keeper dives, and the ball bounces off the touchlines (street rules) so play
never stops. Synthesized WebAudio bleeps only — no audio files, no network.

**Play it:** serve `game/` with any static server (`node serve.ts`, then
open http://localhost:8080) or open `game/index.html` via a static host.

**Structure:** `game/src/config.js` (tunables), `state.js` (match state),
`input.js` (keyboard + mouse), `physics.js` (ball, passes, shots, tackles,
goals), `ai.js` (teammates, opponents, goalkeepers), `render.js` (pitch,
crowd, players, HUD), `audio.js` (synthesized sounds), `scenes.js`
(deterministic match moments for the screenshots), `main.js` (game loop).
