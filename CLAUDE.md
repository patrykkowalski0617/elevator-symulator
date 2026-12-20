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
- The game steers the satisfaction bar with the tools of `tools.ts` (each has a group, a gap with a random extra, an effect); hidden levers stay
  below 15% of the game (the study measures it).
- Answers to the user are in Polish and short.
- **When you write a prompt for another instance, start it with who you are**, e.g. "Od: szef projektu (gameplay i balans)", "Od: instancja UI",
  "Od: instancja katalogu", "Od: instancja dźwięku", "Od: instancja pogody". The reader must know at once who is asking and what that instance owns.
  Put every text meant to be pasted in its own code block, so that the user can copy it.
