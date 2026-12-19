# Lift Manager

A game about keeping the guests of a growing tower happy. One run is **The Tower**: an endless game, the building grows by itself from 5 to 11 floors, one floor at a time (after 4:00, 8:12, 12:36, 17:12, 22:00 and 27:00, a perk at each) (the run is a week from Monday to Sunday: the weekend has no morning rush; a new shelf in the shop five seconds after every floor; the higher levels of an upgrade come to the shop one minute after the level before it; salaries, subscriptions and electricity +18% per floor above five; the patience of new guests follows the bar quietly (mercyAt in the director); the crowd breathes in waves; the scenes of the building never play in a crowd (sceneroom.ts: they take the emptiest lobby, fewer people come meanwhile, a scene is never dropped, it waits and the building lets fewer people in; only the painter and the cleaner are exceptions); most guests come alone and nobody new comes when too many already wait in the building (crowdValve); when the player is bored the VIPs, breakdowns and alarms come up to 2.5x more often; alarms from the 12th minute; a milestone at 30 minutes, the game ends only when the satisfaction hits zero; see DESIGN_LONG_GAME.md), you cheer people up, send cars, repair breakdowns and spend coins in the shop. Everything the player reads is in English.

## Where things are

| path | what |
|---|---|
| `src/simulation/engine.ts` | the pure simulation: `step(sim, dtMs)`, people, cars, perks (no React) |
| `src/game/game.ts` | rules: scoring (`applyEvent`), the shop (`UPGRADES`), difficulties, the clock of the day |
| `src/game/director.ts` | the rhythm of the run: eras, the crowd, `planTick` (what happens in one tick: the game and the bots both use it) |
| `src/game/runplan.ts`, `runevents.ts` | the plan of a run from its seed (shop order, events, perks) and what the events and the helpers (engineer, dispatcher, concierge) do |
| `src/game/attention.ts` | the attention model: weight and span of every event, the band the bots measure |
| `src/game/levels.ts`, `catalog.ts`, `demos.ts`, `faces.ts` | the base level, the catalog of everything in the game and its demo scenes, faces |
| `src/game/longstudy.ts`, `study.ts`, `long.driver.ts` | the bots (styles of play) and the balance study, see BALANCE_STUDY.md |
| `src/context/` | `BuildingContext` (floors, cars, what is bought), `ShaftContext` (the simulation loop and the actions) |
| `src/components/game/` | the game UI: `Game.tsx` (state and layout), `useHeartbeat.ts` (one beat of the game every 250 ms), `Screens.tsx`, `Panels.tsx` (chips, shop, test lab), `CatalogOverlay.tsx`, `AmbientLife.tsx` (the sky), `theme.ts` and `icons.tsx` (the look of the interface), `GameStyled.tsx` |
| `src/components/{building,floor,shaft,car,stickman}/` | the building and the people |

Tests: `yarn test` (simulation, rules, director, the catalog scenes and a smoke test of the whole app). The balance drivers are not run by `yarn test`.

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `yarn start`

Runs the app in the development mode.<br />
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.<br />
You will also see any lint errors in the console.

### `yarn test`

Launches the test runner in the interactive watch mode.<br />
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `yarn build`

Builds the app for production to the `build` folder.<br />
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.<br />
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `yarn eject`

**Note: this is a one-way operation. Once you `eject`, you can’t go back!**

If you aren’t satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you’re on your own.

You don’t have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn’t feel obligated to use this feature. However we understand that this tool wouldn’t be useful if you couldn’t customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: https://facebook.github.io/create-react-app/docs/code-splitting

### Analyzing the Bundle Size

This section has moved here: https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size

### Making a Progressive Web App

This section has moved here: https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app

### Advanced Configuration

This section has moved here: https://facebook.github.io/create-react-app/docs/advanced-configuration

### Deployment

This section has moved here: https://facebook.github.io/create-react-app/docs/deployment

### `yarn build` fails to minify

This section has moved here: https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify

### Little surprises

`src/game/curiosities.ts` is a catalog plus a scheduler of rare, harmless events (the phone, the railing jumper, little scenes; the things that fly by are no surprises any more, see below). They are dense in the first minutes of a run, when the player has nothing to fix, and thin out later. The first one happens the moment the game starts. Fillers of the sky (kind `filler` in the catalog, drawn by `AmbientLife`: bird, flock, plane, balloon by day, bat and saucer at night) are a category of their own: the surprise scheduler never draws them; `useHeartbeat` launches one the moment a run starts and then every 22-42 s by day and 14-26 s by night while the tower has at most 6 floors (`FILLER_MAX_FLOORS`), and every one of them flies horizontally above the roof (the balloon too: the one a kid lets go of, and the one in the catalog scene). The floors of the first buildings are lower (`maxFloorPx` in `BuildingStyled`: 60 px up to 4 floors, 66 at 5, 76 at 6, 86 at 7, 93 from 8). Entries have a rarity (`rarity` in the catalog): everyday ones, rare ones (weight x0.45, cooldown 5-8 min: flock, plane, balloon, cleaner, plant, railing jumper, fire alarm) and very rare ones (weight x0.15, cooldown 20+ min: the painter, the flying saucer, the power cut). The test lab lists the whole catalog (rare marked with a star, very rare with two) and launches any of them by hand; the lab exists only in the development build. A surprise comes about every 48 s at the start, every 1.5 to 4 min later (twice as rare as it was: the player could not follow them), and none starts for 12-15 s after something new appears in the shop, after the first time the player can afford an upgrade, or after a purchase. The wall socket (rare): a guest who waits alone walks to the socket at the end of the lobby (a small plate drawn on every floor), plugs the phone in on a cable and stands there while the waiting time stands still (`charging` on the passenger, `CHARGE_MS` in the engine, the same walk as the coffee break), then walks back with no calming bonus. Catalog visibility: the everyday cast and the rules are `always: true` (readable and playable from the start); the real surprises stay grey (a dark silhouette, "???") until they are met. Bars: every size of the top and bottom bar comes from the base in `components/game/theme.ts` (SP, R, FS, H, BAR); `styleBase.test.ts` fails when a raw pixel number is written in one of the bar components. Newer guests: the dog walker (rare, by day), the night shift (at night) and the resident in big headphones (role `music`, x1.5 patience: the music makes the wait pass). The service lift (shop, 130 coins, 3+ cars) is one car with a yellow band: wheelchairs, prams and trolleys ride only in it, and it carries ordinary guests too. The first five minutes show a coach line (HUD tip, or a strip on a phone).

### Look of the bars

`src/components/game/theme.ts` holds the one base of spacing (`SP`), corner radius (`R`), text size (`FS`) and heights (`H`, `BAR`) that the header, the footer, the chips and the buttons keep to. Do not add other values there: pick from the base. The shop allows four cars on every screen; on a phone the riders stand closer in the cabin (`slot()` in `src/layout.ts`).

### Layout that scales (phone and desktop)
Every lobby measures itself (ResizeObserver in `Floor.tsx`) and draws what fits: two windows in a roomy lobby (200 px and more), one in a middle one, none in a narrow one; windows shrink with the floor height; floor numbers shrink in a narrow lobby; the wall socket is drawn only in a roomy lobby or while somebody charges there. A shaft is 38 px on a phone (`carW()` in `layout.ts`), 44 px elsewhere. The building is at most `BUILDING_MAX_W` (640 px) wide on a desktop and the two panels stand next to it on a wide screen. In development `?floors=13&cars=4` in the address sets the building size. The catalog lists only what the player has seen (`markSeen`); new faces give no coins, so the first run and the twentieth are the same game.

## Salaries, subscriptions and the engineer's visit

People who are hired are on the payroll (Concierge 2/4 coins a minute, Dispatcher 3) and services are subscriptions (Maintenance contract 2/3, Remote monitoring 2). The shop shows them as a dashed strip under the text of the item (amber = salary, blue = subscription) and a red "Salaries and subscriptions" line over the list. They are paid in full out of the rent every minute (only the electricity is capped at 70% of the rent). The engineer who just comes (no maintenance contract) charges 10 coins once per visit. The study tools measure the crowding of the lobbies (waiting people per floor per era and per hour of the clock) and how long the bar of satisfaction stays green, yellow and red.

## Money is told in game time, the smelly guest

Recurring costs are told per DAY of the clock on the wall (ten real seconds are an hour, a day is four real minutes), never per real minute: the electricity of a car is 17 coins a day, a concierge 8 (16 on level 2), a dispatcher 12, the maintenance contract 8 (12), remote monitoring 8; the number next to the coins is "+N/day". Durations of a few seconds (the engineer arrives in 4 s, patience) stay in real seconds.

"The smelly guest" (a rare little surprise, an olive coat) lets one go as he steps out of the lift: a green cloud stays in the car for 9 s and whoever gets in (or is still riding) makes a sick face (the face "Stinks!" in the catalog). The engineer with a free car rides it up (he is first in the queue) and repairs standing at the doors of the broken one.
