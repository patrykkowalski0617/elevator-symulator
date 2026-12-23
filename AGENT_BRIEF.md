# Brief for the agents (the lead keeps it; every goal has a check that can be run)

## Rules for every agent
- Only the lead commits and pushes, and only when the user gives the sign. No `git add -A`, no stash, nothing removed gets restored (the spotlight is gone).
- Answers to the user in Polish, short. A text meant to be pasted goes in its own code block. A prompt for another instance starts with "Od: <role>".
- Every change comes with a test or a study line that proves the goal. `tsc` and `CI=true yarn test --watchAll=false` are green before the work is reported.
- The state is written down after every step (BALANCE_STUDY.md, memory `project_open-threads.md`), so that a break of the limit loses nothing.
- Catalog/demos/README change together with the feature. The numbers of balance belong to the lead (director.ts, game.ts, tools.ts, runplan.ts, engine.ts).

## The rule of frozen parameters (the user)
When a quantity is tuned (the population, the throughput of the building), it is FROZEN: it stays at its level and is never moved to tune something else. The rest is tuned around it. A frozen value is written down here with the date and the study that fixed it.
Frozen so far: `BUILT_FOR_WAIT_S = 30` in throughput.ts (the wait the building is built for; people in the building <= throughput x 30 s / 60), the interfloor share `INTERFLOOR_SHARE = 0.08`, the hush (2:00-4:30 on the clock; it was 23:54-4:12 until the user asked for a livelier night). Do NOT move them to tune other things; tune patience, loss, warmth, coins instead.

## The one task of the agent now: THE THROUGHPUT GOVERNOR
The game computes the throughput of the building all the time (how many people the cars can carry in a minute, from cars, speed, floors, doors) and decides on the spot whether one more person comes in, and on which floor. No timer and no "a minute without arrivals": at night the same governor lets nobody in when the building cannot be emptied in time, so the night is empty because the arithmetic says so. Scenes (the painter, the gardener, a quarrel...) are placed in the empty part of a floor, and they count as people in the governor.
- Floor-to-floor rides are halved (lobby <-> floors stay); the rides are not replaced by others.
- Check: the study row "nights with a completely empty building %" = 100 on all difficulties; people in the building never above the cap; no freeze of the game (the longest wait and the overrun stay in range); fewer crowded floors.
- Then the value of the throughput is frozen.

## Absolute goals (the user: "bezwzględnie")
1. **POPULATION (priority one, never changed afterwards).** The tower is a residential building: the main directions are lobby -> floors and floors -> lobby. Rides between the other floors are cut by half (not replaced by other rides). Far fewer people in the building at once, fewer crowded floors. The rest of the balance is tuned AROUND it (slower cars, patience, income...), the population is not touched again.
   - Check: share of floor-to-floor rides <= 50 % of today's; mean waiting per floor and "packed lobbies" in the study; a cap of people in the building and/or a throughput governor (arrivals wait while the cars are saturated) with a study line.
2. **The shop never loses a thing.** Every level of every upgrade is on the shelf from its first opening for good; what cannot be bought yet says why ("you must buy X first", "next level with the next floor"). The same number of things comes to the shop at every building level (about 4-6). Nothing is held back by a timer on a button or by the game; only the price and the coins decide, except the stated prerequisites. A rich player at 10 floors always has something to buy.
   - Check: `shopschedule.test.ts`, a test that a bought item stays in the list (high-speed drives!), the study: coins at the end 60-350.
3. **The empty night.** Every night on every difficulty the whole building is empty for a moment at least (group control must work). Check: the study row "nights with a completely empty building %" = 100.
4. (Colours of the bar: the first floor starts with yellow - the UI instance does it, not the lead.)

## Gameplay and balance goals (the lead)
- The targets of `score.js` (memory `project_balance-targets.md`): wins Normal 55-75 / Hard 35-62 / Easy 85-100, green/yellow ranges, give-ups in 10 s <= 9, worst fall <= 26, decision overload <= 24 %, first-era bar >= 70, detectability <= 15 %, a surprise about every 30 s.
- Stars live in the HUD and at milestones (floor built, shop complete) - awaiting the user's decision.
- The overrun lobby needs a counter on screen (prompt for the UI instance).
- Concierge: during an alarm everybody goes down; only some must come back to their task.
- The sound of the repair plays only when the engineer stands in front of the car, not while he walks to it.

## Catalog, UI and animation goals (other instances)
- Catalog: the dog hushing does not work and there is no "your turn".
- Catalog: the power-cut animation is not the shortest possible: people get into the cars, the cars start, the power cut comes; no needless taking of people around before it.
- Undiscovered emotions have question marks while undiscovered people fade out: one way of hiding for both - fading out.
- Desktop, weather in the catalog: wrong layout. The animation on the left, the description on the right, as in the other tabs.
- Catalog, weather: switching the weather, countries etc. changes nothing in the preview.
- Sunny weather: the dark glasses are not centred on the faces.
- Santa shows negative emotions: he must be neutral or cheerful, never negative.
- Why does the engineer yawn all the time?

## Stop conditions
- A goal is done when its check is green. An agent stops after 3 tries on one goal without progress and reports what blocks it.
