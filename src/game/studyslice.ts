import * as fs from "fs";
import { play, PROFILES, Result } from "./study";
import { Difficulty } from "./game";

export const runSlice = (name: string, levels: number[], diffs: Difficulty[], seeds: number) => {
    const out = process.env.STUDY_OUT || "study";
    const rows: Result[] = [];
    levels.forEach(li => {
        diffs.forEach(d => {
            PROFILES.forEach(p => {
                for (let s = 1; s <= seeds; s++) {
                    rows.push(play(li, d, p, s));
                }
                fs.writeFileSync(out + "/" + name + ".json", JSON.stringify(rows));
            });
        });
    });
};
