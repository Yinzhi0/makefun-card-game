# Lanternfall — Duel of the Four Suits

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Yinzhi0/makefun-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Yinzhi0/makefun-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Madame Vesper keeps the last lit table in the city. Across a lantern-lit
green felt, you duel her with a deck of the Four Suits — **Ember ♥** burns,
**Tide ♠** draws, **Thorn ♣** mends, **Star ♦** shines. Spend growing
lantern-light to summon Cinder Foxes, Tide Serpents, Mossback Bears and the
First Lantern itself, trade blows creature-to-creature, and snuff her
24 hearts before she snuffs yours.

## How to play

- Each turn your **lantern-light** grows by 1 (up to 8) and refills; every
  card shows its light cost in the blue gem. You draw a card each turn.
- **Click a glowing card** in your hand to play it. Creatures land tired and
  ready next turn (green glow); spells resolve at once — Kindle Bolt and
  Starfall burn Vesper directly, Undertow drags down a creature you click,
  Second Tide draws, Thorn Salve mends, Overgrowth buffs your board,
  Wildfire scorches hers.
- **Attack:** click a ready creature, then click an enemy creature (both
  strike each other) or Madame Vesper herself to go for her hearts.
- Vesper plays back: she summons greedily, takes good trades, removes your
  biggest threats and goes for lethal when she can. An empty deck bites
  for 2 hearts a turn, so don't stall forever.
- First to reduce the other to 0 hearts takes the lantern — victory and
  defeat screens included, with a rematch button.

Sounds are synthesized with WebAudio — card swishes, spell chimes, attack
thuds, win/lose arpeggios. No audio or image files; every card is drawn
with CSS.

## Controls

- **Mouse:** click cards to play, click a ready creature then a target.
- **Keyboard:** **1–7** play a card from hand, **Space/Enter** end turn
  (or start), **H** rules, **M** mute, **R** new duel, **Esc** deselect.

## Run it

Static files, no build step, no network. Serve the `game/` folder with any
static server, or use the bundled one:

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshot mode deals genuine game states: `?shot=1` mid-duel table,
`?shot=2` title, `?shot=3` victory, `?shot=4` defeat (see `shots.json`).

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library in
`vendor/makefun-game.ts`.

## Layout

- `game/index.html` — table, heroes, hands, overlays
- `game/style.css` — felt, lanterns, cream-and-gold cards
- `game/src/cards.js` — the Four Suits card pool and deck builder
- `game/src/main.js` — duel flow, attacks, Vesper's AI, screenshot states
- `game/src/audio.js` — synthesized WebAudio sounds

MIT licensed; see `LICENSE`.
