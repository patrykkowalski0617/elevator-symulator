import { play, PROFILES } from "./study";
import { OLD_LEVELS as LEVELS } from "./fixtures";
import { setEndlessPay } from "./game";
import * as fs from "fs";

test("calibration on the old endless tower", () => {
    const li = LEVELS.length - 1;
    LEVELS[li].crowd = 10;
    LEVELS[li].rampPerMin = 8;
    setEndlessPay(1);
    const out: string[] = [];
    (["easy", "normal", "hard"] as const).forEach(d => {
        PROFILES.forEach(p => {
            const ts: number[] = [];
            for (let s = 1; s <= 8; s++) {
                ts.push(play(li, d, p, s).t);
            }
            ts.sort((a, b) => a - b);
            out.push(d + " " + p.name + " median " + ts[4] + " min " + ts[0] + " max " + ts[7]);
        });
    });
    fs.writeFileSync(process.env.STUDY_OUT + "/calib.txt", out.join("\n"));
}, 3000000);
