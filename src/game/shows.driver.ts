// THE STUDY OF THE SURPRISES AND SCENES: how often each one is really seen in bot runs. Run it with `node tools/shows.js` (see that file).
import * as fs from "fs";
import { playLong } from "./longstudy";
import { PROFILES } from "./study";
import { CURIOSITIES, shareWeight } from "./curiosities";

type Count = { [id: string]: number };
const add = (to: Count, from: Count) => Object.keys(from).forEach(k => (to[k] = (to[k] || 0) + from[k]));

test("surprises and scenes", () => {
    const seeds = Number(process.env.SHOWS_SEEDS || 5);
    const lines: string[] = [];
    (process.env.SHOWS_DIFF || "easy,normal,hard").split(",").forEach((diff: any) => {
        const all = { inHours: {} as Count, possible: {} as Count, drawn: {} as Count, shown: {} as Count, due: {} as Count, gaveUp: {} as Count };
        let talks: number[] = [];
        let runs = 0;
        let secs = 0;
        (process.env.SHOWS_PROFILES || "casual,mixed,human").split(",").forEach(n => {
            const p = PROFILES.find(x => x.name === n)!;
            for (let s = 1; s <= seeds; s++) {
                const r = playLong(diff, p, s);
                runs++;
                secs += r.t;
                (Object.keys(all) as (keyof typeof all)[]).forEach(k => add(all[k], r.shows[k]));
                talks = talks.concat(r.shows.talks);
            }
        });
        const rows = CURIOSITIES.filter(c => !c.manual && c.weight > 0);
        const sum = (c: Count) => rows.reduce((a, r) => a + (c[r.id] || 0), 0);
        const per = (x?: number) => ((x || 0) / runs).toFixed(2);
        lines.push(
            `\n=== ${diff}: ${runs} runs, ${Math.round(secs / runs)} s on average. Per run: drawn / SEEN; "of share" = SEEN against what its weight and hours promise (100% = as intended)`,
            "id          weight  possible  drawn   SEEN  of share  gave up"
        );
        rows.forEach(c => {
            const ratio = all.due[c.id] ? Math.round((100 * ((all.shown[c.id] || 0) / sum(all.shown))) / (all.due[c.id] / sum(all.due))) : 0;
            lines.push([
                c.id.padEnd(11), shareWeight(c).toFixed(2).padStart(6), `${Math.round((100 * (all.possible[c.id] || 0)) / (all.inHours[c.id] || 1))}%`.padStart(9),
                per(all.drawn[c.id]).padStart(6), per(all.shown[c.id]).padStart(6), `${ratio}%`.padStart(9), per(all.gaveUp[c.id === "cat" ? "catsearch" : c.id]).padStart(8)
            ].join(" "));
        });
        const full = talks.filter(x => x >= 1).length;
        lines.push(`jokes and chats: ${per(talks.length)} a run, ${Math.round((100 * full) / (talks.length || 1))}% heard to the punchline, ${Math.round((100 * talks.reduce((a, b) => a + b, 0)) / (talks.length || 1))}% of the words said`);
        lines.push(`all surprises seen: ${per(sum(all.shown))} a run`);
    });
    const text = lines.join("\n") + "\n";
    process.stdout.write(text);
    if (process.env.SHOWS_OUT) {
        fs.writeFileSync(process.env.SHOWS_OUT, text);
    }
}, 3000000);
