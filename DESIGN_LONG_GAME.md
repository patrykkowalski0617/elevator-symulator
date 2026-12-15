# One long game (draft, December 2026)

Replaces the seven levels. One continuous run of about 30 minutes; every run starts the
same way and then goes its own way. Decisions so far: the difficulty stabilizes after the
shop is bought, there is an end screen, the "automatics" are shop purchases, trapped
people in a broken car are welcome, the first minutes teach the actions one by one.

## 1. The shape of a run

Eras of about 5-6 minutes. The building grows by itself at the start of an era (the
game adds floors and residents: this is the difficulty, not a purchase). In every era
the player gets, by a slot system:

| slot | what arrives | example |
|---|---|---|
| a new character | someone with their own behaviour | elderly person, courier with parcels, tour group |
| a new event | something that happens to the building | power cut, moving day, a party upstairs |
| a new chore | something the player has to watch | second breakdown at once, express stops to adjust |
| a shop unlock | new things to buy | express, high-speed drives, automatics |
| a pick of three | one permanent perk out of three drawn | a strategy for this run |

Each slot of each era draws its content from a pool for that era (see 3), with the
random generator seeded per run (the seed is shown on the end screen, so a run can be
repeated). Tiers and requirements are respected (express needs two cars, an automatic
needs the chore it relieves).

## 2. What is the same at the start, and what is drawn

Always the same (the first ~90 seconds, so that the teaching works):
- 5 floors, one car, the lobby, the clock, the first residents (ordinary people).
- Actions are taught in this order: cheer somebody up (about 0:20), buy the first
  upgrade (about 0:45, enough coins by then), the first latecomer (about 1:10), send a car (about 1:30).
- The first shop items: doors, coffee, a second car.

Drawn per run (never the same order):
- the order in which characters, events and chores arrive (inside their era pool);
- which shop items unlock when (inside their tier);
- the three perks of every pick;
- the daily rhythm of the first rush hour (which comes first, the morning or the evening).

Fixed by era (so that the game stays learnable): the era in which a mechanic may appear
at the earliest (e.g. express never before era 2, alarms never before era 3).

## 3. Pools (things that can be scaled up)

Characters: the people we have (ordinary, VIP, latecomer, wheelchair, pram, trolley,
kid) and new ones: an elderly person who walks slowly, a courier with a tower of
parcels, a tour group of eight, a dog walker, a night-shift worker, a sleepwalking
child. Each one with its own mood faces and speech.
Events: alarm (we have it), breakdown (we have it), power cut (cars stop between floors,
people get stuck: story), moving day (a wave of trolleys), a party (the crowd goes to one
floor), a VIP delegation, a heat wave (less patience).
Chores: breakdown, impatient people, VIPs, express stops, a second breakdown at the same time.
Automatics (shop): an engineer on duty (maintenance level 3), a dispatcher (sends cars by
itself), a concierge (cheers up whoever is about to leave).
Shop: the 11 items we have plus new ones: a sky lobby, a second express car, a service lift.

## 4. Measuring the attention of the player

The goal: the player always has something interesting to do, but never too much.

From the real play logs (39 endless games): the player clicked about **5.6 times a minute in
the first two minutes**, 15 in minutes 2-5, 9.7 later (when they were losing). So the
beginning really is slow, and the middle is the place where there is most to do.

In the simulation every tick the bot counts the *opportunities* a human could take:
1. something is affordable in the shop (a choice, not only a purchase);
2. somebody is about to give up (patience < 30%): a cheer is useful;
3. a car is broken and the engineer was not called yet;
4. a floor with 4 or more waiting: send a car;
5. the express stops do not fit the demand (a bar is long over a hatched door);
6. an event is going on that needs a reaction.

Measures (per run, per era):
- **opportunities per minute**; target: not below 6 in the first two minutes, 10-14 in the middle, 8-10 near the end (with the automatics doing the rest);
- **the longest gap without any opportunity**; target: below 20 seconds after the first minute (this is the boredom we saw);
- **overload**: how often more than 3 opportunities are open at the same time for more than 10 seconds; target: below 15% of the time in the middle;
- **the flow band**: the share of time with satisfaction between 40 and 85; target: above 70%;
- **the length of the run** of the typical player: the median 25-35 minutes.

A bot with a limited number of actions per minute (the real human number from the logs)
shows when a human cannot keep up.

## 5. Order of the work

1. The attention probe on the current game (a number for the boredom at the start).
2. The smooth difficulty: the growing building and the stabilizing curve, measured with the bots.
3. The slot system with the first pools, the fixed opening, the pick of three.
4. The new characters, events and automatics, one by one, each with its catalog entry and demo scene.
5. The end screen and the seed.
