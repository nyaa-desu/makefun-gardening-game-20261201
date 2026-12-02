# Marigold Hollow — tend Mabel Wren's terraced garden to the Winter Market

[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![make.fun rank](https://make.fun/badge/best-gardening-game-20261201-2200/nyaa-desu/makefun-gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![make.fun reward](https://make.fun/badge/best-gardening-game-20261201-2200/nyaa-desu/makefun-gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

**MARIGOLD HOLLOW: Mabel Wren tends her terraced hillside garden through 4 seasons — 24 plots, 8 crops, 15 market orders, 4 pests, compost & crop rotation.**

Mabel Wren, keeper of Marigold Hollow, has 28 days to the Winter Market: earn
2500 coins and harvest 250 crops, or the village goes hungry. One rule, learned in
ten seconds: **plant, water, pick — and never let the soil go poor.**

## How it plays

- **Plant** with the hand (click a bed, or keys 1–8 to pick a seed); **water** with
  the can (W, 1 water a bed, 12 in the can, refill free at the well with R);
  **tend** with the trowel (T — pull bindweed, chase pests, or work compost in
  for 3 coins with C). E ends the day, P pauses, M mutes.
- **8 crops on their own schedules:** radishes ripen in a day, pumpkins take four
  and pay for it. A crop in its favoured season grows half again as fast and
  sells for a quarter more; in Winter everything grows at half speed. Peas feed
  the soil they grew in, and planting a new family on a bed earns a rotation
  bonus — so every morning is a real choice between what is quick now and what
  the season rewards.
- **Water and soil carry between days:** a bed watered yesterday is still damp
  today, and a bed harvested bare stays poor until it is fed.
- **Trouble, named:** aphids stall a crop, Sir Escargot the snail eats it back,
  Cawley the crow carries a ripe one away, and bindweed chokes an empty bed.
  Chase them off with the trowel or pay for it at harvest.
- **The village orders:** Baker Tilda, Chef Omar, Florist June, Innkeeper Rosa
  and Teacher Fern each want crops and pay over the base price — fill an order
  from the basket for the fastest coins. Sell the rest with SELL ALL.
- **The day ends cleanly:** End Day grows what is watered, lets the pests work,
  and opens a summary — what ripened, what was picked, what was earned, what
  went wrong — then the next morning brings new weather (rain soaks every bed
  free) and fresh orders.

## The screen shows

Coins and water at the top, the season and day in the middle, the Market goal
(2500 coins, 250 crops) with progress bars on the right; Mabel with her watering
can, the tools, and the seed basket with counts on the left; the season calendar
(7-day strip, today in gold), the three market orders, the garden log and the
harvest basket on the right; the 24 beds as the hero in the middle, each one
showing its crop's growth stage, its moisture and its fertility at a glance.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

No build step, no network requests: every file the game loads lives under `game/`.
All art is drawn in code (Canvas 2D) and all sounds are synthesized in code.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to
the output directory and writes `dossier.json` with the vendored make.fun library.

## Licence

MIT — see [LICENSE](LICENSE).
