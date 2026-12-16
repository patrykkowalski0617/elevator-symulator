import * as fs from "fs";
import { playLong } from "./longstudy";
import { PROFILES } from "./study";
import { setEndlessPay, DIFFICULTIES } from "./game";
import { ERAS } from "./director";

test("long game", () => {
    const diff = process.env.LONG_DIFF as any;
    const combos: number[][] = JSON.parse(process.env.LONG_COMBOS || "[[1,2.5]]");
    const base = ERAS.map(e => e.perFloor);
    if (process.env.LONG_HARD) {
        Object.assign(DIFFICULTIES.hard, JSON.parse(process.env.LONG_HARD));
    }
    const rows: any[] = [];
    combos.forEach(([k, pay]) => {
        ERAS.forEach((e, i) => (e.perFloor = base[i] * k));
        setEndlessPay(pay);
        (process.env.LONG_PROFILES || "passive,casual,mixed,lifts").split(",").forEach(n => {
            const p = PROFILES.find(x => x.name === n)!;
            for (let s = 1; s <= Number(process.env.LONG_SEEDS || 6); s++) {
                const r: any = playLong(diff, p, s);
                r.k = k;
                r.pay = pay;
                rows.push(r);
                fs.writeFileSync(process.env.STUDY_OUT + "/long_" + diff + (process.env.LONG_TAG || "") + ".json", JSON.stringify(rows));
            }
        });
    });
}, 3000000);
