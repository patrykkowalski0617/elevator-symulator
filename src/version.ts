// The version of the game shown on the right of the difficulty strip: MAJOR.MINOR.PATCH (the user follows the deployed build by this number).
// Every push raises PATCH by one (and the "version" of package.json with it: version.test.ts); a new feature or a larger change raises MINOR (and PATCH goes back to 0); MAJOR only when the user says so.
export const VERSION = "1.22.11";
/** the name of the game, shown in the strip on top (the title of the menu is the same) */
export const GAME_NAME = "Elevator Manager";
