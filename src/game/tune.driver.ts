import * as fs from "fs";
import { play, PROFILES } from "./study";
import { OLD_LEVELS as LEVELS } from "./fixtures";
import { DIFFICULTIES, setEndlessPay } from "./game";

// candidates: [{ level: index, set: { crowd, goal, ... }, diff?: { hard: {...} }, pay?: number }]
test("tune", () => {
    const file = process.env.TUNE_FILE as string;
    const cands = JSON.parse(fs.readFileSync(file, "utf8"));
    const names = (process.env.TUNE_PROFILES || "casual,mixed,lifts").split(",");
    const seeds = Number(process.env.TUNE_SEEDS || 8);
    const diffs = (process.env.TUNE_DIFFS || "normal,hard").split(",");
    const out: string[] = [];
    cands.forEach((c: any) => {
        const li = c.level;
        const saved = { ...LEVELS[li] };
        const savedDiff = JSON.parse(JSON.stringify(DIFFICULTIES));
        Object.assign(LEVELS[li], c.set);
        if (c.diff) {
            Object.keys(c.diff).forEach(k => Object.assign((DIFFICULTIES as any)[k], c.diff[k]));
        }
        if (c.pay) {
            setEndlessPay(c.pay);
        }
        const line: string[] = [];
        diffs.forEach(d => {
            names.forEach(n => {
                const p = PROFILES.find(x => x.name === n)!;
                let w = 0;
                let t = 0;
                for (let s = 1; s <= seeds; s++) {
                    const r = play(li, d as any, p, s);
                    if (r.status === "won" || r.status === "shop") {
                        w++;
                    }
                    t += r.t;
                }
                line.push(d[0] + ":" + n + " " + Math.round((100 * w) / seeds) + "%/" + Math.round(t / seeds) + "s");
            });
        });
        out.push(JSON.stringify(c) + "\n   " + line.join("  "));
        Object.assign(LEVELS[li], saved);
        Object.keys(savedDiff).forEach(k => Object.assign((DIFFICULTIES as any)[k], savedDiff[k]));
        fs.writeFileSync(file + ".out", out.join("\n"));
    });
}, 3000000);
