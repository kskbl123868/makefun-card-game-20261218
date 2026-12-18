# Emberfall Duel — Cards of the Ashen Court

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/kskbl123868/makefun-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/kskbl123868/makefun-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Bounty: https://make.fun/bounty/best-card-game-20261218-0000

A complete, original card duel in the browser. You are the Ember Knight;
across the table sits **The Warden**, Keeper of the Ashen Court. Both start
at 30 ♥ to his 40 ♥ (he also gets +1 energy). His hand is face-up and his next move is **telegraphed** in the
intent banner — read it, shield it, heal through it, or race him to the kill.

## How to play

- **Energy** refills every turn (3, growing to 5). The green ◆ gem on a card is its cost.
- **Four suits, four jobs** — ▲ Ember burns and breaks, ● Tide heals and draws,
  ■ Stone shields and holds, ◆ Gale strikes and cycles. ✦ Star cards are wild.
- **Resonance:** the second card of a suit you play in one turn surges **+3**
  (damage, shield or heal). Star cards resonate with anything.
- **Shield** absorbs damage until broken. **Burn** ticks at the start of the
  burning fighter's turn. **Thorns** bite attackers back.
- Hands refill to 5 each turn and discards shuffle back in, so the duel
  always ends with someone kneeling.
- Controls: click a card, or **1–7** to play, **←/→** + **Enter** to select
  and play, **Space** to end your turn, **H** help, **M** mute, **R** restart.

## Run it

Static files, no build step, no network:

```sh
node serve.ts          # then open http://localhost:8080
```

or serve `game/` with any static HTTP server and open `game/index.html`
in desktop Chrome. Sound is synthesized with WebAudio — no audio files.

## Layout

- `game/index.html` — the table skeleton
- `game/css/table.css` — Ashen Court styling, card faces, animations
- `game/js/cards.js` — the 18-card pool, suits, deck recipes
- `game/js/engine.js` — rules, Resonance, burn/shield/thorns, Warden AI + intent
- `game/js/render.js` — table, hands, panels, title/help/win/loss overlays
- `game/js/sound.js` — WebAudio synth cues per suit
- `game/js/main.js` — boot, mouse/keyboard input, animated Warden turn
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — title, mid-duel table, victory and defeat, rendered from
  the game itself (`?shot=title|table|win|loss`)

MIT licensed — see `LICENSE`.
