import fs from "fs";
import path from "path";
import * as LAYERS from "./layers";

const { BUILDING, CABIN, SPEECH_SPAN, SPEECH_PRIORITY_SPAN } = LAYERS;

// Every z-index of the game is a name from layers.ts. The fuse box once stood in front of the people because of a bare "z-index: 11" that nobody
// compared with anything: a bare number fails here, so the next thing has to say where it is.
const files = (dir: string): string[] =>
    fs.readdirSync(dir).reduce<string[]>((all, name) => {
        const p = path.join(dir, name);
        return all.concat(fs.statSync(p).isDirectory() ? files(p) : /\.(tsx?|css)$/.test(name) && !/^layers\./.test(name) ? [p] : []);
    }, []);

/** the z-indexes of a source text that hold a bare number (or a name layers.ts does not know) */
const bareLayers = (source: string): string[] => {
    const bad: string[] = [];
    // in CSS up to the semicolon, in an inline style (or `st.zIndex = ...`) up to the end of the value
    const found = source.match(/z-index\s*:[^;]*;?|zIndex\s*(:|=(?!=))[^,;}\n]*/g) || [];
    found.forEach(rule => {
        const value = rule.replace(/^(z-index|zIndex)\s*[:=]/, "");
        const rest = value.replace(/\b([A-Z][A-Z_]*)\.(\w+)/g, (all, scale, name) => {
            const names = (LAYERS as unknown as { [k: string]: { [k: string]: number } })[scale];
            return names && names[name] !== undefined ? "" : "0";
        });
        if (/\d/.test(rest)) {
            bad.push(rule.trim());
        }
    });
    return bad;
};

test("the check finds a bare number", () => {
    expect(bareLayers("z-index: 11;")).toHaveLength(1);
    expect(bareLayers("z-index: -1;")).toHaveLength(1);
    expect(bareLayers("z-index: ${p => (p.box ? 3 : 45)};")).toHaveLength(1);
    expect(bareLayers("style={{ top: 0, zIndex: 5, left: 1 }}")).toHaveLength(1);
    expect(bareLayers("style={{ zIndex: z || 3 }}")).toHaveLength(1);
    expect(bareLayers("st.zIndex = 4;")).toHaveLength(1);
    expect(bareLayers("z-index: ${BUILDING.nowhere};")).toHaveLength(1);
    expect(bareLayers("z-index: ${BUILDING.wall}; z-index: auto; zIndex: PAGE.sheet, top: 5")).toEqual([]);
});

test("no bare z-index anywhere: the names are in layers.ts", () => {
    const bad = files(__dirname).reduce<string[]>((all, f) => all.concat(bareLayers(fs.readFileSync(f, "utf8")).map(b => `${path.relative(__dirname, f)}: ${b}`)), []);
    expect(bad).toEqual([]);
});

test("what is on the wall is behind the people, the words are in front of them", () => {
    expect(BUILDING.wall).toBeLessThan(BUILDING.people);
    expect(BUILDING.wallMark).toBeLessThanOrEqual(BUILDING.people);
    expect(BUILDING.onFloor).toBeLessThanOrEqual(BUILDING.people);
    [BUILDING.symbol, BUILDING.prompt, BUILDING.speech].forEach(z => expect(z).toBeGreaterThan(BUILDING.staff));
    expect(BUILDING.garland).toBeLessThan(BUILDING.speech);
    // the top bubble of a quarrel is still under the weather over the house
    expect(BUILDING.speech + SPEECH_SPAN + SPEECH_PRIORITY_SPAN).toBeLessThan(BUILDING.snowdrift);
    // the riders stand between the back of the cabin and its panel
    expect(CABIN.light).toBeLessThan(CABIN.riders);
});

test("the badge of the developer version is over everything on the page", () => {
    expect(LAYERS.PAGE.devBadge).toBe(Math.max(...Object.values(LAYERS.PAGE)));
});

test("every scale is written from the back to the front", () => {
    Object.values(LAYERS as unknown as { [k: string]: { [k: string]: number } | number }).forEach(scale => {
        if (typeof scale === "object") {
            const z = Object.values(scale);
            expect(z).toEqual([...z].sort((a, b) => a - b));
        }
    });
});

test("the people are the last thing drawn on a floor (equal layers go by the order of the JSX)", () => {
    const src = fs.readFileSync(path.join(__dirname, "components/floor/Floor.tsx"), "utf8");
    const body = src.slice(src.lastIndexOf("return ("), src.lastIndexOf("</FloorStyled>"));
    const after = body.slice(body.indexOf("<StickManSet"));
    expect((after.match(/<[A-Z]\w*/g) || []).filter(tag => tag !== "<StickManSet")).toEqual([]);
});

// a bubble drawn past the system of the bubbles (sayOrder.ts) is covered by the others and covers them: the cat lady's once was
test("every speech bubble is in the system of the bubbles", () => {
    const outside: string[] = [];
    let seen = 0;
    files(__dirname).forEach(f => {
        const src = fs.readFileSync(f, "utf8");
        (src.match(/<Say\b[\s\S]*?<\/Say>/g) || []).forEach(tag => {
            seen++;
            // data-say: it makes way for the others; sayEdge: the color of its owner; sayZ: the last to speak is in front
            if (!/data-say=/.test(tag) || !/sayEdge\(/.test(tag) || !/\bsayZ\(/.test(src)) {
                outside.push(`${path.relative(__dirname, f)}: ${tag}`);
            }
        });
    });
    expect(seen).toBeGreaterThan(0);
    expect(outside).toEqual([]);
});
