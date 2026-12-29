import fs from "fs";
import path from "path";

// Every window over the game goes through components/game/Popup.tsx, so that one the app opens cannot be pressed by a tap meant for the
// building. A window drawn past it would have to cover the page, so everything that does is listed here: a new one fails until somebody
// has said what it is.
const files = (dir: string): string[] =>
    fs.readdirSync(dir).reduce<string[]>((all, name) => {
        const p = path.join(dir, name);
        return all.concat(fs.statSync(p).isDirectory() ? files(p) : /\.(tsx?|css)$/.test(name) && !/\.test\./.test(name) ? [p] : []);
    }, []);
const sources = files(__dirname)
    .map(f => ({ name: path.relative(__dirname, f).replace(/\\/g, "/"), text: fs.readFileSync(f, "utf8") }))
    .filter(f => f.name !== "layers.ts");

/** what stands on the page with position: fixed, as "file Name" (the styled component, or the component that draws it) */
const fixed = (): string[] => {
    const found: string[] = [];
    sources.forEach(f => {
        const re = /position:\s*["']?fixed/g;
        for (let m = re.exec(f.text); m; m = re.exec(f.text)) {
            const before = f.text.slice(0, m.index).match(/^(?:export )?(?:const|function) \w+/gm);
            found.push(`${f.name} ${before ? before[before.length - 1].split(" ").pop() : "-"}`);
        }
    });
    return found.sort();
};

// NOT WINDOWS (bars, panels, scenery, badges), and the windows that carry the guard or are only ever opened by the player
const KNOWN: string[] = [
    // bars, panels, strips and messages that stay on the page
    "components/game/GameStyled.tsx Bar",
    "components/game/GameStyled.tsx CoachStrip",
    "components/game/GameStyled.tsx Hud",
    "components/game/GameStyled.tsx LabDock",
    "components/game/GameStyled.tsx MiniBar",
    "components/game/GameStyled.tsx PowerDim",
    "components/game/GameStyled.tsx SidePanel",
    "components/game/GameStyled.tsx Toasts",
    // scenery and badges
    "components/game/AmbientLife.tsx Rising",
    "components/game/FpsMeter.tsx FpsMeter",
    "components/game/Game.tsx Game",
    "components/game/Screens.tsx Dusk",
    "components/landscape/Landscape.tsx Root",
    "index.css -",
    // windows
    "components/game/Popup.tsx Shade", // the mechanism itself
    "components/game/Screens.tsx Asleep", // carries the guard, see below
    "components/game/GameStyled.tsx Sheet", // the shop drawer of a phone: only the player opens it
    "components/game/SwipeSheet.tsx SwipeSheet" // ...and the dim above it
];

test("nothing new covers the page: a window is made with <Popup> (components/game/Popup.tsx)", () => {
    expect(fixed()).toEqual([...KNOWN].sort());
});

test("no other way to put up a window", () => {
    const allowed: { [name: string]: RegExp } = {
        "components/game/Panels.tsx": /window\.confirm/, // the test lab: the browser's own question, on the developer's click
        "components/game/ShopPreview.tsx": /createPortal/ // a <Popup> drawn outside the lab's column
    };
    const bad = sources.reduce<string[]>(
        (all, f) =>
            all.concat(
                (f.text.match(/window\.(confirm|alert|prompt)|<dialog\b|showModal\(|createPortal/g) || [])
                    .filter(hit => !(allowed[f.name] && allowed[f.name].test(hit)))
                    .map(hit => `${f.name}: ${hit}`)
            ),
        []
    );
    expect(bad).toEqual([]);
});

test("the screen with a look of its own carries the guard", () => {
    const screens = sources.find(f => f.name === "components/game/Screens.tsx")!.text;
    expect(screens).toMatch(/const Asleep = styled\.div`\s*\$\{guardCss\}/);
    expect(screens).toMatch(/<Asleep \{\.\.\.guard\}/);
});
