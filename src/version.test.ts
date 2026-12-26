import { VERSION } from "./version";

// the version of the game (src/version.ts, shown in the top bar) and the one of package.json (shown by npm start) are always the same number:
// every push raises both
test("package.json carries the version of the game", () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const pkg = require("../package.json");
    expect(pkg.version).toBe(VERSION);
});
