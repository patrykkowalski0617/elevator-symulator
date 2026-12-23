# Elevator Manager

A game about keeping the guests of a growing tower happy. You cheer people up, send cars, repair breakdowns and spend coins in the shop. Everything the player reads is in English.

## The game in short

The profile of the game (what it is about, the role of the player and of the game) is [GAME_PROFILE.md](GAME_PROFILE.md).

- **One game is seven stages** (`src/game/week.ts`), one for every height of the tower: up to floor 4, up to floor 5 ... up to floor 10, about 28 minutes.
  **A stage is a level**: one day of the clock (four minutes), two rushes and a quiet midday. There are no names of weekdays.
- **The goal of the stage** is in the top bar: get through to the night (★), with the satisfaction at 50% or more (★★), at 75% or more (★★★), measured when the night closes the stage.
- **The night closes the stage.** Until about 01:30 people still come home (a city house: fewer of them, mostly up from the lobby); from 02:00 nobody new comes in, the building empties, and at 02:30 the game stops on the night screen: the stars of the stage,
  the new floor (built in the night), a strategy for the next stage (one of three perks). Then the quiet rest of the night is time for the shop.
- **A lost stage** (satisfaction 0, or an overrun lobby) is played again from the night before. **The night of the last stage completes the tower** (up to 21 stars); the next tower can be harder.
- **Every stage adds one thing:** floor 5 VIPs and breakdowns, floor 6 carts and kids, floor 7 fire alarms, stage 5 the heaviest evening, the last two stages a quiet morning.
  Every new shelf of the shop opens in a night.
- **One worker at a time.** The painter, the cleaner, the gardener and the caretaker with the lamp never are in the building together (`WORKERS` in `curiosities.ts`).
- **Crowd.** The demand follows the building a sensible manager has that day (`REF_BUILDING` in `throughput.ts`), not the player's own cars: who builds better has
  shorter queues, who falls behind (or leaves a car broken) has longer ones. The player's own throughput is only a safety cap and the measure of the empty night.
- **No rubber band.** Characters and events come as often as such things happen in life (`tools.ts`, the rarity of the catalog), never because the bar is high or low.
- **Scenes** play in random places where they fit (`sceneroom.ts`); they keep only their own lobby free and never change how many people come.

## Where things are

| path | what |
|---|---|
| `src/simulation/engine.ts` | the pure simulation: `step(sim, dtMs)`, people, cars, perks (no React) |
| `src/game/game.ts` | rules: scoring (`applyEvent`), the shop (`UPGRADES`), difficulties, the clock of the day |
| `src/game/director.ts` | the rhythm of the run: eras, the crowd, `planTick` (what happens in one tick; the game and the bots both use it) |
| `src/game/runplan.ts`, `runevents.ts` | the plan of a run from its seed (shop order, events, perks) and what the events and the helpers (engineer, dispatcher, concierge) do |
| `src/game/attention.ts` | the attention model: weight and span of every event, the band the bots measure |
| `src/game/levels.ts`, `catalog.ts`, `demos.ts`, `faces.ts` | the base level, the catalog of everything in the game and its demo scenes, faces |
| `src/game/curiosities.ts` | the catalog and scheduler of little surprises (see below) |
| `src/game/longstudy.ts`, `study.ts`, `long.driver.ts` | the bots (styles of play) and the balance study, see [BALANCE_STUDY.md](BALANCE_STUDY.md) |
| `src/context/` | `BuildingContext` (floors, cars, what is bought), `ShaftContext` (the simulation loop and the actions) |
| `src/components/game/` | the game UI: `Game.tsx` (state and layout), `useHeartbeat.ts` (one beat of the game every 250 ms), `Screens.tsx`, `Panels.tsx` (chips, shop, test lab), `CatalogOverlay.tsx`, `AmbientLife.tsx` (the sky), `theme.ts` and `icons.tsx` (the look of the interface), `GameStyled.tsx` |
| `src/components/{building,floor,shaft,car,stickman}/` | the building and the people |
| `src/version.ts` | the version shown in the HUD (`MAJOR.MINOR.PATCH`, PATCH +1 per push) |

## Scripts

| command | what |
|---|---|
| `yarn start` | runs the app in development mode at [http://localhost:3000](http://localhost:3000); the page reloads when you edit |
| `yarn test` | the test runner in watch mode: simulation, rules, director, the catalog scenes and a smoke test of the whole app |
| `yarn build` | the production build in `build/` |

The balance drivers are not run by `yarn test`. In development, `?floors=13&cars=4` in the address sets the building size.

The project was bootstrapped with [Create React App](https://create-react-app.dev/) (React 16, TypeScript, styled-components).

## Money is told in game time

Recurring costs are told per DAY of the clock on the wall (ten real seconds are an hour, a day is four real minutes), never per real minute. The number next to the coins is "+N/day". Durations of a few seconds (the engineer arrives in 4 s, patience) stay in real seconds.

| cost | per day |
|---|---|
| electricity of a car | 17 |
| concierge | 8 (16 on level 2) |
| dispatcher | 12 |
| maintenance contract | 8 (12 on level 2) |
| remote monitoring | 8 |

- **Salaries and subscriptions.** The Concierge and the Dispatcher are on the payroll; the maintenance contract and remote monitoring are subscriptions. The shop shows them as a dashed strip under the text of the item (amber = salary, blue = subscription) and a red "Salaries and subscriptions" line over the list. They are paid in full out of the rent; only the electricity is capped, at 70% of the rent (`ELECTRICITY_SHARE_MAX`).
- **The engineer's visit.** An engineer who just comes (no maintenance contract) charges 10 coins once per visit. With a free car he rides it up (he is first in the queue) and repairs standing at the doors of the broken one.
- **Study tools.** They measure the crowding of the lobbies (waiting people per floor per era and per hour of the clock) and how long the bar of satisfaction stays green, yellow and red.

## Little surprises

`src/game/curiosities.ts` is a catalog plus a scheduler of rare, harmless events: the phone, the railing jumper, little scenes.

- **Timing.** They are dense in the first minutes of a run, when the player has nothing to fix, and thin out later. The first one happens the moment the game starts. A surprise comes about every 48 s at the start and every 1.5 to 4 min later. None starts for 12-15 s after something new appears in the shop, after the first time the player can afford an upgrade, or after a purchase.
- **Rarity** (`rarity` in the catalog):
  - everyday;
  - rare (weight x0.45, cooldown 5-8 min): flock, plane, balloon, cleaner, plant, railing jumper, fire alarm;
  - very rare (weight x0.15, cooldown 20+ min): the painter, the flying saucer, the power cut.
- **Fillers of the sky** (kind `filler`: bird, flock, plane, balloon by day, bat and saucer at night) are a category of their own, drawn by `AmbientLife`. The surprise scheduler never draws them. `useHeartbeat` launches one the moment a run starts and then every 22-42 s by day and 14-26 s by night, while the tower has at most 6 floors (`FILLER_MAX_FLOORS`). All of them fly horizontally above the roof, the balloon too.
- **Newer guests.** The dog walker (rare, by day), the night shift (at night) and the resident in big headphones (role `music`, x1.5 patience: the music makes the wait pass).
- **The wall socket** (rare). A guest who waits alone walks to the socket at the end of the lobby (a small plate drawn on every floor), plugs the phone in on a cable and stands there while the waiting time stands still (`charging` on the passenger, `CHARGE_MS` in the engine; the same walk as the coffee break). Then he walks back with no calming bonus.
- **The smelly guest** (rare, an olive coat). He lets one go as he steps out of the elevator: a green cloud stays in the car for 9 s, and whoever gets in (or is still riding) makes a sick face (the face "Stinks!" in the catalog).
- **The service elevator** (shop, 130 coins, 3+ cars). One car with a yellow band: wheelchairs, prams and trolleys ride only in it, and it carries ordinary guests too.
- **The coach line.** The first five minutes show a coach line (HUD tip, or a strip on a phone).
- **The test lab** lists the whole catalog (rare marked with a star, very rare with two) and launches any entry by hand. It exists only in the development build.
- **The catalog.** The everyday cast and the rules are `always: true` (readable and playable from the start); the real surprises stay grey (a dark silhouette, "???") until they are met. The catalog lists only what the player has seen (`markSeen`). New faces give no coins, so the first run and the twentieth are the same game.

## Look and layout

### The bars

`src/components/game/theme.ts` holds the one base of spacing (`SP`), corner radius (`R`), text size (`FS`) and heights (`H`, `BAR`) that the header, the footer, the chips and the buttons keep to. Every size of the top and bottom bar comes from it. Do not add other values there: pick from the base. `styleBase.test.ts` fails when a raw pixel number is written in one of the bar components.

### Layout that scales (phone and desktop)

- Every lobby measures itself (ResizeObserver in `Floor.tsx`) and draws what fits: two windows in a roomy lobby (200 px and more), one in a middle one, none in a narrow one. Windows shrink with the floor height, floor numbers shrink in a narrow lobby, and the wall socket is drawn only in a roomy lobby or while somebody charges there.
- A shaft is 38 px wide on a phone (`carW()` in `layout.ts`) and 44 px elsewhere. On a phone the riders stand closer in the cabin (`slot()` in `src/layout.ts`). The shop allows four cars on every screen.
- The building is at most `BUILDING_MAX_W` (640 px) wide on a desktop, and the two panels stand next to it on a wide screen.
- The floors of the first buildings are lower (`maxFloorPx` in `BuildingStyled`): 60 px up to 4 floors, 66 at 5, 76 at 6, 86 at 7, 93 from 8.
