# SOLSTICE — REBORN / 元素战灵

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Competition rank](https://make.fun/badge/best-card-game-20261218-0000/forlovgn123-netizen/1121212/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Competition reward](https://make.fun/badge/best-card-game-20261218-0000/forlovgn123-netizen/1121212/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

Original offline procedural elemental card combat. Open `game/index.html` in Chrome.
No installation, external runtime assets, network service, or game build step.
The browser interface is Chinese with English secondary labels.

## Play
Six generated cards and four energy per round: choose defense, direct damage,
control, a summon, or elemental resonance according to the enemy's public intent.
Two active summons can fight on entry and at round end. Every new hand is composed
by a seeded generator using seven elements, twelve carriers, sixteen actions,
eight traits, four rarities, and variable costs and values. A seed recreates a run.
Combine two cards with the fusion control (1 energy to fuse; pay the higher card
cost to play). The result inherits the primary trait, both elements and uses both
carriers' distinctive attacks; the second effect is scaled. Different element
pairs have different reactions. Complete rules and costs are shown in the UI.

Play by clicking cards or pressing 1–6. Space ends the round. Enter starts or
restarts; Escape closes the rules overlay. Sound and animation speed can be toggled.
Win by reducing the boss to zero before your own life runs out.
The backdrop is a floating celestial battlefield rather than a gambling table.

## Source structure
- `game/index.html`, `game/style.css`: screens and layout.
- `game/src/cards.js`: compositional card grammar and reactions.
- `game/src/engine.js`: deterministic battle, effects, summons, opponent and fusion.
- `game/src/art.js`: procedural elemental art selection and card illustrations.
- `game/src/effects.js`: combat choreography, movement, particles and sound.
- `game/src/ui.js`: input, rendering and transitions.
- `game/assets/`: new original art, no externally hosted assets.
- `vendor/makefun-game.ts`: unmodified official kit library.
- `main.ts`: official-layout output builder.
- `screenshots/`: four untouched browser JPEGs.
- `tests/`: automated seeded mechanics and true offline browser gameplay.
- `scripts/standalone.py`: generates an additional portable, single-file HTML.

## Rebuild and verify
Node.js >=22.18:
```sh
mkdir build-a build-b
MAKEFUN_OUTPUT_DIR=build-a node main.ts
MAKEFUN_OUTPUT_DIR=build-b node main.ts
diff -r build-a build-b
node tests/reborn-engine.test.cjs
python scripts/standalone.py /tmp/SOLSTICE_Reborn.html
```
Browser test (requires Python, Playwright, Pillow and Chromium):
```sh
python -m playwright install chromium
python tests/reborn-browser.py /tmp/solstice-shots /tmp/solstice-effects
```
Set SOLSTICE_CHROME to a custom Chromium binary if needed.
Test uses offline Chromium, normal UI clicks and real start/finish states.
No injected victory, defeat or screenshot mockups. The seeded machine strategy
test covers all grammar categories but does not exhaust all possible interactions.
The portable HTML is an extra player-facing distribution, not the kit entry: use
the split game with main.ts for the kit. See ASSET_CREDITS for art provenance.

## Status: local review only
Official kit init was attempted before the first game write but could not anchor
the run because there was no entrant wallet. Native agent-session export wasn't
available. Git commits and actual terminal/browser test outputs are local review
evidence, not an accepted make.fun transcript. No transcript was fabricated or
substituted. No contest submission, account creation, signature, or payment.
