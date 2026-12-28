// How often is every surprise and scene really seen? Bots play whole runs by the rules of the game (src/game/showrunner.ts) and count.
//   node tools/shows.js                              all difficulties, 3 styles of play, 5 seeds each (about half an hour)
//   node tools/shows.js --diff=easy --seeds=2        quicker
//   node tools/shows.js --profiles=human --out=shows.txt
// (the driver is copied to a test file for the time of the run: it is too long for the ordinary tests)
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.join(__dirname, "..");
const driver = path.join(root, "src", "game", "shows.driver.ts");
const test = path.join(root, "src", "game", "shows.study.test.ts");
const env = { ...process.env, CI: "true" };
process.argv.slice(2).forEach(a => {
    const m = /^--(diff|seeds|profiles|out)=(.+)$/.exec(a);
    if (!m) {
        throw new Error("unknown option " + a);
    }
    env["SHOWS_" + m[1].toUpperCase()] = m[1] === "out" ? path.resolve(m[2]) : m[2];
});

fs.copyFileSync(driver, test);
let status = 1;
try {
    status = spawnSync(process.execPath, [require.resolve("react-scripts/scripts/test", { paths: [root] }), "--watchAll=false", "--env=jsdom", "shows.study"], { cwd: root, env, stdio: "inherit" }).status;
} finally {
    fs.unlinkSync(test);
}
process.exit(status || 0);
