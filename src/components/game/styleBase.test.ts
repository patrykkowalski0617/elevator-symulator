import fs from "fs";
import path from "path";

// The bars and their controls keep to one base of sizes (theme.ts: SP, R, FS, H, BAR). A raw number of pixels in one of these
// components is how the "thousand sizes" mess started: it fails here, so the next one cannot sneak in.
// the bar components are in GameStyled; the buttons (Btn, IconBtn) live in the shared controls (../ui)
const SOURCE = fs.readFileSync(path.join(__dirname, "GameStyled.tsx"), "utf8") + "\n" + fs.readFileSync(path.join(__dirname, "../ui/Button.tsx"), "utf8");
const BAR_COMPONENTS = ["Pill", "Display", "ClockChip", "Btn", "IconBtn", "CarChip", "MiniBar", "MiniRow", "Bar", "ShopBtn"];
const SIZE_PROPS = /^\s*(height|min-height|width|font-size|border-radius|padding|gap|margin)\s*:\s*(.*);\s*$/;

const blockOf = (name: string): string[] => {
    const start = SOURCE.indexOf(`export const ${name} =`);
    expect(start).toBeGreaterThanOrEqual(0);
    const end = SOURCE.indexOf("\n`;", start);
    return SOURCE.slice(start, end).split("\n");
};

test.each(BAR_COMPONENTS)("%s takes its sizes from the base (no raw pixels)", name => {
    const bad = blockOf(name).filter(line => {
        const m = SIZE_PROPS.exec(line);
        if (!m) {
            return false;
        }
        // a value counts as raw when it has a number with px and does not get it from a ${token}
        const raw = m[2].replace(/\$\{[^}]*\}/g, "");
        return /(^|[^\d.])[1-9]\d*(\.\d+)?px/.test(raw);
    });
    expect(bad).toEqual([]);
});

test("the bars share one height for every control and one for every readout", () => {
    // the pill, the clock and the coins are readouts; the button, the icon button and the chip are controls
    const uses = (name: string, token: string) => blockOf(name).some(line => line.includes(token));
    ["Pill", "ClockChip", "Display"].forEach(n => expect(uses(n, "H.readout")).toBe(true));
    ["IconBtn", "CarChip"].forEach(n => expect(uses(n, "H.control")).toBe(true));
    expect(uses("Btn", "H.control")).toBe(true);
});
