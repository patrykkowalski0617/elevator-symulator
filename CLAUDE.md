# Working on this repo with several Claude instances

**The project lead (the instance that owns gameplay, balance and releases) is the only one that commits and pushes.**
The other instances (UI, catalog, sound, animation) edit the working tree, and when a piece of work is done they say so in their reply
to the user (what was done, which files) and leave the commit to the lead. Do not `git commit`, `git push`, `git stash` or `git add -A`.

- The lead commits the whole tree in one go after `tsc` and the tests are green, bumps `src/version.ts` (PATCH on every push, MINOR for a
  feature, MAJOR only when the user says), and pushes. Files that several instances touched go in the same commit.
- Never restore something that was removed (the spotlight is REMOVED: do not bring it back and do not dig into why).
- The balance (numbers in `src/game/director.ts`, `game.ts`, `tools.ts`, `runplan.ts`, `src/simulation/engine.ts`) belongs to the lead: it is
  tuned by bot studies (`BALANCE_STUDY.md`). Ask before changing a number there.
- The catalog (`src/game/catalog.ts`, `demos.ts`) changes together with the feature it describes.
- Characters have a body of their own; behaviours (headphones, the phone, the window, the quarrel...) are put on an ordinary guest from the queue
  (`src/game/tools.ts`: `BEHAVIOURS`). A guest does one thing at a time, except the pairs listed there.
- The game steers the satisfaction bar ONLY with the tools of `tools.ts` (each has a group, a gap with a random extra, an effect, a character the player can see).
  There are NO hidden levers: no thermostat of the arrivals, no valve, no kinder start, no quiet help of the patience, no forgiving of waves of give-ups
  (all removed in 1.9.0). The number of people is governed by the throughput of the cars (`src/game/throughput.ts`, the wait it is built for is FROZEN).
- **Small UI controls (button, slider, select, checkbox, text field, tile, segmented, disclosure) live only in `src/components/ui/`** and are imported from `../ui`. Never draw a raw `<button>`/`<input>`/`<select>` or a one-off styled copy in a panel; a new kind of control is added there.
- **Every window over the game is made with `<Popup>` (`src/components/game/Popup.tsx`)**, or `usePopupGuard` for a screen with a look of its own. Never draw a dialog, a full-page dim or a
  `window.confirm` of your own. A window the APP opens takes no presses for a moment (the player is tapping the building); only one the PLAYER asked for says `openedBy="player"`;
  one that can be opened both ways says who did it this time (see the pause in `Game.tsx`). Left out means guarded. No `armed` timers of your own. `src/popupGuard.test.ts` guards it.
- **What stands in front of what is decided only in `src/layers.ts`.** Every `z-index` is a name from there (`BUILDING.wall`, `PERSON.worn`, `PAGE.window`...), never a
  bare number; the guide on top of the file says which name a new thing takes. What hangs on the wall is always behind the people. `src/layers.test.ts` guards it.
- Answers to the user are in Polish and short.
- **When you write a prompt for another instance, start it with who you are**, e.g. "Od: szef projektu (gameplay i balans)", "Od: instancja UI",
  "Od: instancja katalogu", "Od: instancja dźwięku", "Od: instancja pogody". The reader must know at once who is asking and what that instance owns.
  Put every text meant to be pasted in its own code block, so that the user can copy it.

## Two languages: English and Polish (`src/i18n`)

- Every text the player sees is written **in English in the code** and shown through `t("...")` (`tn(n, one, other, ...)` when it counts something).
  Its Polish goes to `src/i18n/pl/<part>.ts` in the same change. Never write a Polish string into the game code, never glue a sentence from pieces:
  use places (`t("Floor {0}", n)`).
- Tables of texts (catalog, upgrades, jokes...) stay English; translate where they are SHOWN, never where the game compares or stores ids.
  A new table of texts is added to `data()` in `src/i18n/i18n.test.ts`.
- `t` is often taken (time): import it as `tr` there. The development tools (test lab, FPS meter, item list) stay in English.
- `i18n.test.ts` fails on a missing translation, a stale one, a double one and on words written straight into JSX.
