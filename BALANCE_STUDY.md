# Balance study (December 2026)

Headless bots play the real rules of the game (the same arrivals, VIPs, special
guests, breakdowns, alarms, rent and shop as `Game.tsx`) so that the difficulty of
a level can be measured instead of guessed.

## Where it lives

- `src/game/study.ts`: the bot (`play`) and five profiles
  - `passive`: buys nothing, does nothing
  - `casual`: buys (mixed order), calls the engineer after 9 s, does not cheer people up. The "typical player".
  - `mixed`, `lifts`, `lobby`: buy in different orders, cheer people up, call the engineer after 3 s, send a car where 4+ people wait. The "good player".
- `src/game/studyslice.ts`: runs a set of levels x difficulties x profiles x seeds and writes JSON.
- `src/game/*.driver.ts`: test drivers. They are NOT run by `npm test`. To use one, copy it
  to `*.test.ts`, set `STUDY_OUT` to an existing folder (and `STUDY_SEEDS`, `TUNE_FILE`, ...),
  run `CI=true npx react-scripts test <file>`, and delete the copy afterwards.
  - `study_run.driver.ts`: the main study (edit the level list; 10 seeds, ~1000 runs, ~25 min on 4 cores when split in 4 files)
  - `calib.driver.ts`: compares the bots with real play logs (see below)
  - `tune.driver.ts`: tries candidate level parameters (`TUNE_FILE` is a JSON list of `{ level, set, diff?, pay? }`)
- `src/game/study_analyse.js.txt`: a small node script that prints the win table from the JSON files.

Run the drivers on a copy of the project outside `src` when somebody is playing: a
change in `src` reloads the dev server.

## Calibration against real players

The real play logs (`playlogs/*.json`, written by `src/setupProxy.js`) contained
endless-tower games only. On the endless tower as it was then (crowd 10, +8 a minute,
pay x1) the median survival of the bots was:

| difficulty | real players | casual | mixed |
|---|---|---|---|
| Normal | ~280 s | 320 s | 325 s |
| Hard | ~165 s | 123 s | 133 s |

So `casual` is a fair "typical player", and the other profiles are "good players".
A good bot is much better than a human at the endless tower with the new numbers
(it buys the whole shop in 6-7 minutes), so use the bots to compare variants, not to
predict human minutes.

## Targets used

Win rate over 10 seeds (campaign levels: the game says "won"; endless tower: the whole
shop was bought before satisfaction hit zero).

| difficulty | passive | casual | good player |
|---|---|---|---|
| Easy | >= 50% | >= 85% | >= 95% |
| Normal | <= 35% | 55-80% | >= 85% |
| Hard | <= 10% | 20-50% | 55-85% |

Plus: no level easier than an earlier one, and every level passable.

## Result of the main study (before any tuning)

Win rate, casual / best good player:

| level | Easy | Normal | Hard |
|---|---|---|---|
| First Day | 100 / 100 | 100 / 100 | 100 / 100 |
| Commuters | 100 / 100 | 100 / 100 | 70 / 80 |
| VIP Visits | 100 / 100 | 90 / 100 | 60 / 70 |
| Grumpy Monday | 100 / 100 | 100 / 100 | 20 / 50 |
| Skyscraper | 90 / 90 | **40** / 70 | **0** / 10 |
| Rush Hour | 100 / 100 | 70 / 70 | **0** / 20 |
| Endless Tower | 100 / 100 | **100** / 100 | **90** / 100 |

Problems found:
1. Skyscraper and Rush Hour on Hard are not passable (the satisfaction hits zero after 80-100 s of 150-180 s).
2. Skyscraper on Normal is harder than Rush Hour: the curve is not monotone.
3. The endless tower is too easy since the pay was raised to x2.5.

## Partial tuning (stopped here, the design is going another way)

Skyscraper (level 4), win rate over 8 seeds, `crowd / patienceScale / goal`:

| candidate | Normal casual / mixed / lifts | Hard casual / mixed / lifts |
|---|---|---|
| 22 / 0.85 / 55 (now) | 38 / 63 / 63 | 0 / 0 / 0 |
| 22 / 0.95 / 55 | 38 / 75 / 75 | 13 / 0 / 0 |
| 18 / 0.95 / 55 | 63 / 63 / 75 | 13 / 13 / 13 |
| 15 / 0.85 / 55 | 75 / 75 / 75 | 13 / 75 / 50 |

(The goal hardly matters: the games are lost on satisfaction, not on the number of deliveries.)
Rush Hour (level 5): `crowd 25 / patience 0.9` gives Normal 63 / 88 / 88 and Hard 13 / 38 / 13.
Nothing of this was applied to the game.

## Other findings worth keeping

- The shop costs 3750 coins in total (cars 630, doors 310, coffee 290, music 85, sensor 55, maintenance 190, group control 80, VIP key 90, express 280, hall indicators 260, high-speed drives 1480).
- Deliveries paid 4-7 coins; before the x2.5 pay on the endless tower a good bot bought only 1526 coins of the shop on Normal and 628 on Hard. A car costs 4 coins a minute in electricity.
- Group control (parking of idle cars) hardly ever acts under load because the cars are never idle. A zone dispatch (each car prefers its own part of the building) changed the delivered number by only 1-3%.
- The game does not stop when the shop is bought, and then nothing is left to do: the difficulty has to keep growing by itself (see the idea below).

## Idea on the table: one long game of about 30 minutes

Instead of seven separate levels: the difficulty grows smoothly with the size of the
building (the game adds floors and residents itself), the shop opens in stages, the
player picks a strategy from the start, and chores (the engineer, cheering people up,
sending cars, express stops) grow with the building and are later relieved by bought
"automatics". Decisions so far: the difficulty should stabilize after the whole shop is
bought (not rise for ever), there is an end screen, the automatics are shop purchases, and people
trapped in a broken car are welcome (story).

## Attention probe: the current game (baseline, 10 seeds, medians)

`play()` also returns how often something new to decide appeared (the shop became affordable,
somebody is about to give up, a car is broken and nobody called the engineer, 4+ people wait on a floor):
`opsEarly/opsMid/opsLate` per minute, `maxGap` (the longest time without a new thing after the first minute, s)
and `overload` (% of the time with more than 3 things open at once).

| game | ops/min early / mid / late | longest gap | overload |
|---|---|---|---|
| endless Normal, casual | 8.5 / 10.3 / 9.2 | 38 s | 23% |
| endless Normal, mixed | 5.5 / 7.3 / 8.4 | 49 s | 18% |
| endless Hard, casual | 11.5 / 14 / 19.8 | 31 s | 58% |
| endless Hard, mixed | 10 / 11.7 / 14.4 | 34 s | 47% |
| Skyscraper Normal, casual | 24 / 8 / - | 11 s | 59% |

So on Normal the quiet stretches of 40-50 seconds are real (the boredom of the start), and on Hard the
game is overloaded half of the time: both sides are far from the targets (a gap below 20 s, overload below 15%).

## Feeling buttons (development only)

In the development build the side panel has three buttons (and the keys B, T, F): 😴 Boring, 🤯 Too much, 👍 Fun.
Each press writes a `feel` row into the play log (`playlogs/*.json`) with the time of the game and a few numbers about
the building: `{ k: boring|toomuch|fun, sat, coins, wait, low (people about to give up), broken, cars, floors, hour }`.
Compare the moments with the attention probe of the bots (`opsEarly/opsMid/opsLate`, `maxGap`, `overload` in `study.ts`).
