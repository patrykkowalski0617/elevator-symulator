# Lift Manager

A game about keeping the guests of a growing tower happy. One run is **The Tower**: an endless game, the building grows by itself from 5 to 13 floors every six minutes (a milestone at 30 minutes, the game ends only when the satisfaction hits zero; see DESIGN_LONG_GAME.md), you cheer people up, send cars, repair breakdowns and spend coins in the shop. Everything the player reads is in English.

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

`src/game/curiosities.ts` is a catalog plus a scheduler of rare, harmless events (sky things, the phone, the railing jumper). They are dense in the first minutes of a run, when the player has nothing to fix, and thin out later. The first one happens the moment the game starts. Entries have a rarity (`rarity` in the catalog): everyday ones, rare ones (weight x0.45, cooldown 5-8 min: flock, plane, balloon, cleaner, plant, railing jumper, fire alarm) and very rare ones (weight x0.15, cooldown 20+ min: the painter, the flying saucer, the power cut). The test lab lists the whole catalog (rare marked with a star, very rare with two) and launches any of them by hand; typing `ROBERT` (capital letters) opens the lab in a production build too and remembers it.

### Look of the bars

`src/components/game/theme.ts` holds the one base of spacing (`SP`), corner radius (`R`), text size (`FS`) and heights (`H`, `BAR`) that the header, the footer, the chips and the buttons keep to. Do not add other values there: pick from the base. The shop allows four cars on every screen; on a phone the riders stand closer in the cabin (`slot()` in `src/layout.ts`).
