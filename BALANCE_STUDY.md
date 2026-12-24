# Balance study (December 2026)

Headless bots play the real rules of the game (the same arrivals, VIPs, special
guests, breakdowns, alarms, rent and shop as `Game.tsx`) so that the difficulty of
a level can be measured instead of guessed.

## Where it lives (after the seven levels were removed)

- `src/game/longstudy.ts`: the bot of the Long Day (`playLong`), with the attention probe.
- `src/game/study.ts`: the styles of play (`PROFILES`: passive, casual, mixed, lifts, lobby, express, rush, comfort, human) and `seeded`.
- `src/game/long.driver.ts`: the driver. It is NOT run by `npm test`. Copy it to `long.test.ts`, set `STUDY_OUT` to an existing folder
  and `LONG_DIFF` (easy/normal/hard), optionally `LONG_PROFILES`, `LONG_SEEDS`, `LONG_COMBOS` (`[[k, pay]]`, use `[[1,0.75]]`), `LONG_HARD` (JSON, overrides Hard), `LONG_TAG`;
  run `CI=true npx react-scripts test long.test` and delete the copy afterwards.
- The bots of the seven old levels, their drivers (`calib`, `tune`, `study_run`) and the analysis script were deleted together with the levels
  (see git history before the commit "The seven levels are gone"). The sections below that talk about levels are history.

Run the drivers on a copy of the project outside `src` when somebody is playing: a change in `src` reloads the dev server.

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

## The long game: tuning of the director (bots, 6 seeds, medians)

`src/game/director.ts` + `src/game/longstudy.ts`. Win = the whole run (30 minutes) and the whole shop bought.
The crowd is `floors x perFloor x (0.85..1.15 inside an era) x rush hour`, the pay is `LONG_PAY`, `k` below is the factor of the first `perFloor` numbers (1.3 ... 1.6).

| difficulty | k / pay | casual | mixed | lifts | the shop is complete |
|---|---|---|---|---|---|
| Easy | 2.4 / 0.7 | 6/6 | 6/6 | 6/6 | 1120-1170 s |
| Normal | 2.7 / 0.75 | 5/6 | 5/6 | 3/6 | 1200-1480 s |
| Normal | 3.0 / 0.85 | 4/6 | 5/6 | 3/6 | 1000-1370 s |
| Hard (old multipliers) | 2.4 / 0.7 | 0/6 | 0/6 | 0/6 | never (lost after 5 minutes) |
| Hard (gentler, `LONG_HARD`) | 2.4 / 0.75 | 3/6 | 4/6 | 3/6 | 1280-1430 s |
| Hard (gentler) | 2.7 / 0.75 | 2/6 | 4/6 | 1/6 | 1270-1510 s |

Chosen: k = 2.7 (baked into `ERAS`), `LONG_PAY` 0.75, `LONG_HARD`. That puts the typical player (casual) at about 80% on Normal and
a third on Hard, the good player at 65-85%, and the whole shop after 20-25 minutes.

Still open: the `lifts` strategy (cars and doors first) is clearly weaker than the other two (the spread is above the
20 points we want), the longest quiet stretches are 35-50 s in the middle of the run (they must come down below 20 s), and
every profile differs only by the order of the purchases: the real strategies will come with the perks to pick.
Also the "satisfaction between 40 and 85" measure is useless (the satisfaction of a good player stays near 100), and the
"overload" measure counts floors that stay crowded for a long time as open all the time.

## The long game with the improved bots (6 seeds, medians; `LONG_PAY` 0.75, `LONG_HARD`)

New styles: `express` (keeps the stops of the express car where the demand is), `rush` (sends a car to the lobby / to the top before the rush hours),
`comfort` (coffee, music, indicators first, cheers up everybody below 50% patience, no sending) and `human` (the mixed order, 10 actions a minute at most, the engineer after 6 s).
New measures: `overload` = % of the time with more than 3 new things to decide in the last 10 s, `flow` = % of the time with 1-3.

| style | Easy won | Normal won | Hard won | shop complete (Normal) | overload Normal / Hard | longest gap Normal / Hard |
|---|---|---|---|---|---|---|
| casual | 6/6 | 4/6 | 1/6 | 1498 s | 32% / 35% | 45 / 36 s |
| mixed | 6/6 | 5/6 | 6/6 | 1485 s | 25% / 29% | 45 / 49 s |
| lifts | 6/6 | 4/6 | 1/6 | 1258 s | 28% / 33% | 59 / 34 s |
| express | 6/6 | 5/6 | 2/6 | 1425 s | 31% / 36% | 45 / 38 s |
| rush | 6/6 | 4/6 | 2/6 | 1474 s | 25% / 34% | 37 / 29 s |
| comfort | 1/6 | 0/6 | 0/6 | never | - | - |
| human | 6/6 | 5/6 | 4/6 | 1387 s | 28% / 38% | 50 / 37 s |

Findings:
1. Normal is fine (4-5 of 6 for every working style, the spread is within 20 points). Easy is trivially won by everyone.
2. Hard is too sensitive to the style: `mixed` 6/6 against `casual` and `lifts` 1/6. The difference is cheering up and sending cars; the
   gentler `LONG_HARD` is still a cliff. Candidate: a little more patience on Hard (0.9 -> 0.95).
3. `comfort` is not viable at all (it does not buy cars, so it drowns in the first minutes). Either comfort items must matter more or this is
   a trap strategy; for the real game the picks must not allow a hopeless start.
4. Overload is 25-38% on Normal and Hard (target below 15%) and the longest gaps are 30-70 s (target below 20 s): the probe is still
   dominated by crowded floors and bursts; the real remedy is the automatics (engineer on duty, dispatcher, concierge) and more varied events.
5. `express` does not give an edge yet: the stops are managed, but the demand is mostly one-to-one with the lobby.

## Improvement loop (iterations 1-9, stage copy, 20 seeds for the later ones)

What changed and why:
1. `comfort` order now starts with a car (without it the style lost in the first minutes) and has a limit of 14 actions a minute; the orders of `lifts` and `express` got a coffee early (all-in on speed lost in era 3).
2. The attention probe also counts a mismatch of the express stops as a new thing to decide.
3. The rhythm is gentler: rush hour 1.7 (was 1.8), quiet hours 0.8 (was 0.7); between the rush hours special guests come twice as often. The longest quiet stretch fell from 40-50 s to 28-39 s.
4. Hall indicators were the dominant strategy: with 55% longer patience for everybody waiting for an assigned car, the pure comfort style won 100% on Normal and 70% on Hard at any crowd. **Weaker indicators (+15/30/40% instead of +20/40/55%, `engine.ts`) pull all styles into one band.** NOT yet applied to the game (see below).
5. After that everything was too hard, so `perFloor` is 7% lower (baked into `ERAS`), and the Hard of the long game is `{crowd 1.05, patience 1, loss 1.1, coins 0.95}`.

Result (20 seeds; the indicator change is assumed):

| style | Normal (k 0.93) | Hard (final) |
|---|---|---|
| casual | 55% | 30% |
| mixed | 70% | 65% |
| lifts | 50% | 30% |
| express | 80% | 60% |
| human (10 actions a minute) | 80% | 35% |
| comfort | 90% | 70% |

Targets met: the typical player (casual) 55% on Normal and 30% on Hard, good players 60-80% on Normal / 60-70% on Hard.
Not met: the spread between styles is 30-40 points (limit 20); the longest quiet stretch is 30-40 s (target 20); overload 33-42% (target 15%),
because the number of new things per minute is 14-24, above the 10-14 that was planned. All of that needs content, not tuning: the automatics and new events.
Normal ends with a shop complete after 22-26 minutes.

## The endless run, with the plan, the helpers and the attention model (iterations 10-12)

The game is one endless run (`runplan.ts`: the seed decides the order of the shop, the events and the perks; `runevents.ts`: the events and the helpers; `director.ts`: the rhythm). The study (`longstudy.ts`, `study.ts`; fast runner outside the repo) plays whole runs with four profiles (novice, casual, mixed, human) on 16 seeds.

**Difficulty of the endless run (`LONG_NORMAL`, `LONG_HARD`, `LONG_PAY` 0.85).** Neutral multipliers made the game easy once the night, the second express and the concierge were in, so the values were raised:

| | crowd | patience | loss | coins |
|---|---|---|---|---|
| Normal | 1.14 | 0.97 | 1.07 | 1.00 |
| Hard | 1.20 | 0.93 | 1.15 | 0.97 |

Wins over 16 seeds each (to 30:00 with everything built): Hard 44-69% (target 55-85% for good players: met), Normal 62% novice, 94% casual, 75% mixed, 88% human (target 55-80%: casual is too easy, the novice mostly wins, as planned). There is a cliff between roughly 67% and 100% wins, the next tuning has to be done with small steps.
Hard stayed the same between iterations 11 and 12, so it is stable.

**The attention model (`attention.ts`).** Every event of the game, including every message the game shows, has a weight (units of attention) and a span (seconds); the load is the sum of what is still asked, and the target is a band: below 1.0 is boredom, 1.0 to 4.5 is the pleasant zone, above 6.0 is too much. Events are also split into *world* (characters, things, surprises) and *survival* (people giving up, breakdowns, alarms): Easy is meant for the world, Hard for survival, Normal in between. What is familiar asks less: every time a kind of event happens it gets a little more familiar (down to 25% of its weight), and the habit fades after about 150 s without that kind of event, so rare things keep their full weight (`makeNovelty`).
First measurement (the bots only count what the game logs, so this is a floor): mean load 0.8, 75% of the time below the boredom line, never above the overload line, longest stretch with nothing new to discover 44-57 s. The weights and the sources need calibration (guest arrivals and the small reactions are not counted yet), and what is certain is that the game needs more small things to look at in the quiet minutes. That is why the sky was added (birds, planes, a balloon, bats and, rarely, a UFO; every 22-50 s, purely visual), and the phone: about one guest in four takes out the phone when kept waiting alone, and the waiting counts 45% less for 14 seconds.

**Things added in this stretch** (all in the catalog and, where it has sense, with a demo): the second express car with its own stops, the engineer on duty and the dispatcher, the concierge who picks the busiest floor (level 2: faster, four guests at a stop), power cut with panic and a run for the stairs when the doors are still open, heat wave, moving day, office party, VIP delegation, elderly guest, tour group, double breakdown, perks at every new floor, night traffic (1:00-5:00), sky life, the phone.

**Goals of the loop, honestly:**
met: Hard for good players 55-85%, the novice bot mostly wins Normal and passes 6 minutes, no dominant perk (win rates by perk differ by 10-25 points on Hard, none above 100%), same seed gives the same plan, every novelty has a catalog entry, tests and the production build are green.
not met: casual on Normal is 94% (target 55-80%), the spread between styles is above 20 points on Normal, the longest quiet stretch of the bots is 34-47 s (target 20), overload 17-30% (target 15%), operations a minute 12-17 (planned 10-14). The attention model is not calibrated yet.

## Iterations 13–14: the pacer and the little surprises

- `src/game/pacing.ts`: notable guests (wheelchair, pram, cart, kid, elder, tour group, VIP) are no longer thrown by per-tick dice. A pacer keeps a memory: minimum gap per kind, 6–14 s between any two, a long breath now and then, variety weights (never the same kind three times), and the rate drops to zero while the attention load is above the band. Result over 12 seeds: 83 notable guests per run (156 without the pacer), 0 triples, 0 pairs closer than 6 s. The run was easier, so Normal's crowd was raised (1.18 in e8, then re-tuned).
- `src/game/curiosities.ts`: a catalog of harmless surprises (bird, flock, plane, balloon, bat, saucer, the phone, the railing jumper) with a scheduler front-loaded to the start of a run: one every 24 s (×0.6–1.5) for four minutes, 96 s by minute ten, then every 1.5–3.5 min. Never twice in a row, cooldown per kind, nothing starts above the attention band. Bots log them as the attention kind `curiosity` (w 0.5).

### Surprises: what the player has seen
Every surprise is a catalog entry in `curiosities.ts` (sky, guest, scene). The progress of the player remembers which ones were seen (`seen["cur:<id>"]`). A new one is shown only in the first five minutes of a run (night things: when the night comes); a known one may come back later, but only when the attention load is below 1.6, i.e. in a dull moment. The first run therefore has an empty "second round", which is fine. The test lab lists the whole catalog. Scenes in the building (`components/floor/scenes.tsx`): burning lamp with a ladder (the head touches the ceiling), a window that is opened and, a minute or two later, closed by somebody else, the red railing, a quarrel in the queue, shopping, the courier, the plant, the cleaner who mops every floor on both sides (he walks across the shafts in full view, leaves a bucket and a wet floor sign), the painter of the stairs.

Rarity tiers (iteration 15): everyday (weight x1), rare (x0.45, cooldown 300-480 s) and very rare (x0.15, cooldown 1200-2400 s). The painter and the saucer are very rare, the cleaner is rare: nobody paints stairs as often as floors are mopped. The balloon is rarer than the plane. The first surprise happens at second 0. Alarms: at least 480 s apart with a mean wait of 180 s on top (about one per 11 min in the tall tower); the power cut takes part in the event deck but never twice within 720 s. The first four minutes keep their density (one every 24 s), so the numbers of the earlier iterations do not change; the bots were NOT re-run after these changes, which is the first thing to do (quiet gap, overload, attention).

The actors of surprises are dressed differently from ordinary guests (crimson/top hat, navy/woolly hat, brown uniform/yellow cap, mustard/straw hat, party hats, hard hat, paper hat, bowler), and the cars are limited to four on every screen.

## Iteration 16 (not measured yet: for the night run)

Added after iteration 15, all of it untested by the bots:

- Two new surprises: the dog walker (rare, by day, from the ground floor) and the night shift (at night). Only for the eyes (`Passenger.role`).
- The service lift (shop item `service`, 130 coins, needs 3 cars): the last non-express car takes only guests with size above 1 (wheelchair, pram, trolley) and no other car takes them (unless it is broken). It joins the "heavy" shelf items in `runplan.ts`, so the unlock times of the whole shop shifted (12 later items instead of 11). The bots' shopping lists (`src/game/*driver*`) do not buy it yet.
- The opening coach (`src/game/coach.ts`): lessons only in the first five minutes (watch the first guest, cheer a waiting one, send a car), each stops being shown once the player did it.
- Cars are limited to four on every screen.

To measure at night: quiet gap, overload, style spread, attention model (about 80% bored in the last run), Hard difficulty after the surprises, and the value of the service lift for a bot.

## Iteration 17 – Hard was easier than Normal

Found: LONG_HARD had a smaller crowd (1.2) than LONG_NORMAL (1.3), so bots won 81–88% on Hard against 58–67% on Normal.
Tried (16 seeds x 4 profiles, service lift in place): crowd 1.5 / patience 0.90 / loss 1.20 / coins 0.95 gave 25–56% wins (too hard);
crowd 1.38 / patience 0.92 / loss 1.15 / coins 0.97 gave 44–56% (casual 9/16, mixed 7/16, human 9/16, novice 7/16). Kept the last one.
Still open: longest quiet gap 37–46 s, over% 19–24, attention ~79% bored.

## Iteration 18 – a surprise every 70 to 120 s in the late game

curiosityGap after 600 s: was 96 to 216 s, now 70 to 120 s. Normal, 16 seeds x 4 profiles: wins 8/11/11/9 of 16 (novice/casual/mixed/human), unchanged
within noise; losses still cluster at 1600-1800 s (eras 4 and 5). Quiet gap 40-52 s and ~79% "bored" attention did not move: the attention model gives
a small surprise only 0.5 units, so the metric does not see them. Not changed on purpose (moving the weight would only tune the metric).
Next lever if wanted: era 4-5 pressure (the losses), not more surprises.

## Iteration 19 – the human beats the metric

The user played Easy for 5 minutes: too many surprises, no attention left for the shop. Iteration 18 (more surprises) is reverted; the gap is now
48 s up to 4 min, 48-138 s up to 10 min, then 138-238 s: twice as rare as before. A new "quiet" window (12-15 s) holds the surprises when the shop
shelf grows, when the player can first afford an upgrade, and after a purchase (`quietUntil` in useHeartbeat). Eras 4 and 5 ease to 3.8 per floor
(n9, Normal: casual 75%, mixed 81%, human 75%, novice 50%). The bot "bored" metric is NOT a goal any more.

## Iteration 20 – the scorecard (`study/score.js`) and the long run tuned against it

Every change is now checked against target ranges (win rate, bar zones, bar per era, waiting, coins, bursts, shop pace), one change at a time.
Done (Normal, 16 seeds x 4 profiles, tension director ON, which is the default from now on): last eras 3.8 and 3.35 per floor, night rhythm 0.08
(the lobbies empty by 5:00), top shop prices up (cars 360, drives 750, express 190/300), burst forgiveness 0.3, patience spread +-21 s with the same mean.
Result: Normal 67% bot wins, bar green 61 / yellow 33 / red 5, coins left 350, bar fall in 20 s 25. Hard (crowd 1.5, patience 0.9, loss 1.2, coins 0.95): 52% wins, novice 25%.
Open by design: waiting per floor in the last era stays near 5 (cutting the crowd by a quarter lifts the wins to 94%), so the crowd is the challenge and the night is the relief.

## Iteration 21 – fewer guests, less patience (the user's direction)

The user: far fewer little people, but more impatient; Easy is for the story and the secrets (a surprise about every 30 s, even for the ones already
known), Normal and Hard stay manageable. Fewer guests alone makes everything too easy (crowd 0.85 with patience 0.72-0.8: 81-86% wins, and the
income does not drop with the crowd, so a 1.5 coin factor left 3400 coins). Patience is what gives the guests weight back:
Normal 0.95 / 0.66 / 1.25 / 1.05 (crowd / patience / loss / coins): 61% wins, green 65 / yellow 27 / red 6, shop complete at 1548 s.
Hard 1.05 / 0.66 / 1.3 / 0.95: 39% wins (novice 38, casual 50, mixed 44, human 25). Easy 0.65 / 0.8 / 0.9 / 1.0: 98% wins, 97% green, coins left 280,
shop complete at 1721 s. Crowd -27% on Normal at the same difficulty. Surprises on Easy: base gap 29 s, drawn x0.6-1.5 (`curiosityTune`), known and unseen at any time.

## Iteration 22 – the tower grows by one floor at a time (4:00, 8:12, 12:36, 17:12, 22:00, 27:00; 5 to 11 floors)

The user: +1 floor every ~4 minutes, the first after 4, the last gap 5 and the ones between in between; every growth is a visit at the shop (a perk of three): 6 picks, not 4.
`GROWTH_AT` / `floorsAt` / `growthAt` in the director; eras (6 min) keep only the features and `perFloor` (rescaled: 3.0 / 4.08 / 4.43 / 4.48 / 4.15).
Fewer floors make the same crowd much easier (shorter trips): Normal at the old settings won 86% and left 911 coins, so the crowd went up again.
Final (bots, 16 seeds x 4 profiles): Normal 1.0 / 0.6 / 1.25 / 0.95 (the run before it with patience 0.62: 81% wins, green 63 / yellow 35 / red 2), Hard 1.24 / 0.6 / 1.3 / 0.92 (45% wins),
Easy 0.8 / 0.7 / 0.9 / 0.94 (100% wins, green 96). The scorecard measures what the player meets now: surprises per run (Easy about 59, a gap of at most 43 s),
visits at the shop (36-38 per run, the longest stretch without one about 190-210 s) and the shop in the last era. Open: decisions overload 30-39% on Normal/Hard,
"coins left" flips between 15 and 800 for a small change of the coin factor (it depends on whether the bot finished the shop before the end).

## Iteration 23 – playability: the week, the shop in step with the floors, the economy that grows with the tower

From the user's play on Normal (8 floors): nothing to do at times, too crowded most of the time, too much cash (everything bought, the express car all four levels at once).
Added and measured (Normal 1.0 / 0.55 / 1.3 / 1.0, Easy 0.8 / 0.7 / 0.9 / 1.0, Hard 1.25 / 0.6 / 1.3 / 1.0):
the run is a week (weekend: no morning rush, a steady midday, a softer evening; Friday evening heavier), waves of 53 and 97 s on the crowd (depth 1.4, QUIET 0.7, RUSH 1.8),
a new shelf of the shop 5-8 s after every new floor (the four heavy items in the last slots), the next level of an upgrade only 90 s after the one before,
salaries, subscriptions and the electricity +18% per floor above five (it replaced the coin factor as the lever for the coins left),
the quiet help `mercyAt` (patience of new guests +12% when the bar is under 30, -5% above 85; Easy x1.5, Hard x0.5), the green push of the tension director builds up over 7 minutes,
the alarm from the third era, and the bored boost (VIPs, breakdowns, alarms up to 2.5x when the attention is under BORED_BELOW).
Results: Normal 77% wins, green 54 / yellow 41 / red 6, coins left 280; Easy 97%, coins 188; Hard 59%, coins 283. The shop is complete at about 1925 s.
Open: packed lobbies (>3 per floor) 33-50% of the day, decisions overload 21-32%, worst fall of the bar in 20 s 34-35.

## Iteration 24: smaller groups, a valve on the building, levels come to the shelf

The user (Easy, 8 floors, 14:50): about ten people on every floor, scenes lost in the crowd, groups drop in at once in the rush hours. Also: no timers on shop buttons, only coins and what is on the shelf.

- Arrivals: 85 % singles, 15 % pairs (was 60 % singles, the rest 2-3). A rush raises how often somebody comes (`ARRIVAL_RATE` 1.15), not how many at once.
- Singles alone made the game much harder (Normal 77 -> 47 % wins at rate 1.25): a group is served in one stop, singles are not.
- Valve (`crowdValve`): nobody new comes when many already wait in the whole building: full flow up to 20 (Easy), 24 (Normal), 29 (Hard) waiting, zero at twice that. Packed lobbies (>3 per floor): Normal 36 -> 14 %, Easy 34 -> 9 %, Hard 50 -> 32 %.
- With fewer guests the patience had to drop: Normal 0.55 -> 0.40 (wins 94 -> 78 %), Hard 0.6 -> 0.45 (wins 52 %). Easy untouched (100 % wins, no yellow).
- Levels of an upgrade: the "Next level in" timer on the button is gone; level n of an upgrade comes to the shelf `LEVEL_STEP_S` = 60 s after level n-1 (`isOpen`), the shop then says "New in the shop".
- Still outside the target: yellow bar on Normal/Hard (43/54 %), worst 20 s fall (34-37), coins left at the end (5-6: the bots spend everything).

## Iteration 25: a kinder start, less patience, no double breakdowns

- Tried and dropped (no effect on the yellow bar): the mercy help in the yellow band twice as strong and a slower tension ramp (yellow 41 %), a lower valve (16 instead of 20: only easier, Normal 91 % wins), the coins x1.15 (coins left 718-772 at the end, Normal 92 % wins).
- Kept: `earlyEase` (new guests up to 50 % more patient at the start, the usual after ten minutes): the first era of Normal 62 -> 65-67, Hard 59 -> 63-64.
- Patience Normal 0.40 -> 0.34, Hard 0.45 -> 0.42 to bring the wins back: Normal 64 %, Hard 44 % (both in the target).
- Removed on the user's request: "Two cars down" (a breakdown now always takes one car).
- Still outside the target: yellow bar 44/52 %, the worst 20 s fall 37/39, the first era 63-65, give-ups in 10 s 11, decisions overload 29/33 %.

## Iterations 26-33 (the tools of the story, tools.ts)
The hidden cheats (mercy, sensitivity of the bar) were replaced by characters that act both ways (dents: dog, latecomer, gas, quarrel, sniffle,
the bowler hat; lifts: the old man "no rush", the joke, the chat, headphones; relief: the fire alarm). Every tool has a gap with a random extra
(tools.ts), the game picks the group from the bar. New measures in score.js: detectability (hidden levers, aim <= 15%), the mean gap between
surprises (aim about 30 s), the passive player (Normal loses at about 5 min, Hard at 5, Easy at 6-9: Easy still too early). Changes that mattered:
the thermostat of the tension at 35% of its push, the Easy valve 16, a softer wave of give-ups (window 20 s, floor 0.15), a kinder start (+80%
patience at the start), the new floor waits up to 45 s for an alarm, a power cut, a broken car, a quarrel or the lamp. Open: the win rate (Normal 91-98%,
aim 65%) does not follow patience, loss or warmth; worst fall 30-34 (aim 26); give-ups in 10 s 11-14 (aim 9); overload 31-37 (aim 24).

## Iterations g11–g13 (the state at the pause)
Values in the game (director.ts `LONG_*`): Normal crowd 1.0 / patience 0.3 / loss 1.3 / warmth 0.77, Hard 1.25 / 0.34 / 1.3 / 0.68, Easy 0.7 / 0.27 / 1.2 / 0.8.
Normal: win 81 % (target 55–75, a little high), green 67, yellow 30. Hard: win 55 %, green 44, yellow 53 (high). Easy: win 94 %.
Open on Normal and Hard whatever loss/warmth is (they do not move with these numbers): give-up bursts in 10 s 11–12 (target ≤9), decision overload 30–36 % (≤24), worst fall 27 (≤26), first-era bar 65–67 (≥70).
Tried and dropped: wider spread of patience (3600 ms step): it broke the "people take the stairs" engine test and was not proven; reverted.

## g15 (the wave relief) and the state before the 3-day pause (1.8.0)
engine.ts: three give-ups within 10 s soothe everybody still waiting by 25 % of his patience (`WAVE_*`). g15 (crowd 1.0 Normal / 1.25 Hard): give-ups in 10 s 7 / 8 / 7 (target <=9), Normal first era 70, worst fall 25; wins rose (Normal 80 %, Hard 64 %), so crowd went to 1.1 (Normal) and 1.3 (Hard) in the game. g16 (Normal 1.1, Hard 1.35 + warmth 0.75) was still running and is not in the game. Still open: decision overload 28-32 % (<=24), Hard yellow 54 %, Hard green 43 %.

## g18-g20: the hidden levers are gone, the throughput governor is in (1.9.0)
Removed: the thermostat of the arrivals (tensionAt), the valve (crowdValve), the kinder start (earlyEase / mercy), the forgiving of give-up waves, the wave relief of g15. One rule thins the people now: `throughput.ts` (people in the building < cars' throughput x 30 s / 60; at night the same arithmetic empties the building before the hush; the hush is 23:54-4:12). Rides between two upper floors: 8 % (was about 60 %).
g18 (old parameters, no levers): wins 19 / 22 / 42 %: the old numbers lived on the levers. g19 (patience 0.42 / 0.42 / 0.40): Normal 72 %, Hard 66 %, Easy 92 %, empty nights 96-98 %, the shop never complete (coins too few with so few deliveries) -> g20 raises coins (1.5 / 1.3 / 1.5) and softens loss (1.2 / 1.25 / 1.1).
The old targets for lobbies (waiting per floor, packed) are obsolete: the user wants far fewer people.

## w1-w3: the week (1.10.0, GAME_PROFILE.md)
A game is a week, a day is a level (week.ts): the night (01:00) closes the day with its stars (1 survived, 2 at a bar of 50, 3 at 75), the floor is built in the
night, the perks are picked there, every shelf of the shop opens in a night, a lost day is played again from the night before (the bots do not retry: a loss ends
the run). The rubber band is gone: no tool comes more or less often because of the bar (groupWeight, barBite, barLift, alarmRelief, the latecomer's bar factor),
the scenes no longer thin the arrivals (roomThin). The demand follows the reference building of the day (`REF_BUILDING` in throughput.ts), the player's own
cars are a safety cap (1.6x) and the measure of the night. Breakdowns rarer (`BREAKDOWN_MS` 150 s, was 75), the old man "no rush" every 150 s or more.
New study fields: `days` (stars per day), `dayLost`, `muRatio` (the bot's throughput over the reference at noon), `scenes`; `study/week.js` prints them.
- w1 (reference 1/2/2/3/3/4/4 cars): Tuesday killed (losses on day 1), from Thursday the bots were 1.5x over the reference and the week got easier.
- w2 (reference raised later, 1.75 on Tuesday): too hard, Normal 36 % wins, losses on Wednesday.
- w3 (reference 1 / 1.5 / 2.3+doors / 4.1+doors / 4.8+speed+doors / 4.85 / 5.05+2 speed, breakdowns 150 s): Normal novice 50, casual 50, mixed 81,
  human 81 %; Hard 19 / 31 / 75 / 63; Easy 81 / 100 / 100 / 100. Passive loses on Tuesday everywhere (Normal at 5.5 min, Hard 5, Easy 8.5): what the player
  does decides. A good bot is 1.0-1.1x the reference from Thursday on: the end of the week is level, not easy. Stars per day about 2 after Monday.
  Open: worst fall of the bar in 20 s 36-39 (<=26), the mean bar on Wednesday 40-48, Hard surprises per run 23 (short runs).

## Shop prices grow with the tower (1.13.1)
User: "a lot of money left and an empty shop in the later stages". Bots on 1.13.0 (normal): the open shelves were empty from stage 3 on
(everything open bought) while the balance waited at 300-500 for the next shelf. Prices now scale with the floors: `priceScale = 1 + PRICE_PER_FLOOR x (floors - 5)`.
- p20 (0.2 per floor): shelves never empty, but the bots could not afford the throughput the reference building expects: wins N 30 / H 15 / E 73 %. Too much.
- p08 (0.08 per floor, top tower x1.48): balance at the end of a day 50-200, the open shelves keep 250-2500 coins of things, shop bought 90 % (N);
  wins N 51 / H 34 / E 75 % (were 56 / 34 / 76). Chosen. Tool: study/econ.js (LongResult.econ: bought per day, price left on the open shelves).
