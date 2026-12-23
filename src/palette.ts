// THE place for the colors of the game. Define a color here, import it where it is used: do not type a hex / hsl literal into a component.
// (Older components still hold their own literals; move them here when you touch them.)

// ---- the interface: the control panel of an elevator ----------------------------------------------------------------------------
// A graphite plate, brushed text, and one lit lamp color (the amber of a floor indicator) that is used only for what matters right now:
// the numbers, the one thing you can do, the thing you can afford. Red (alarm) is only for danger.
export const T = {
    shaft: "#0f1115", // the deepest layer
    steel: "#181b21", // panels
    plate: "#21252d", // things on a panel
    plateHi: "#2a2f38",
    line: "#343a45",
    text: "#e9ebee",
    muted: "#a0a8b3",
    dim: "#6f7783",
    lamp: "#ffb347", // the lit floor indicator
    lampInk: "#1d1300",
    lampGlow: "rgba(255, 179, 71, 0.35)",
    good: "#5cc47a",
    caution: "#e6b035",
    alarm: "#e5604f",
    info: "#7fb0ff"
};

// ---- the building: the walls of the floors -----------------------------------------------------------------------------------------
// Hue runs from yellow (ground floor) through green, blue and violet to magenta (top floor) and stops there, so the top floor never looks like the ground floor again.
const START_HUE = 60;
const MAX_HUE = 270; // the span of the rainbow: 60 -> 330

/** how a wall is painted: dull (low saturation and lightness), a little see-through */
export const WALL = { s: 30, l: 30, a: 0.7 };
/** the edge of a wall, where the room falls into shadow: same hue, grayer and darker */
export const WALL_EDGE = { s: 65, l: 11, a: 0.9 };
/** the number stenciled on the wall: the hue of its wall, a step lighter (it is paint on the wall, not a sign in front of it) */
export const WALL_NUMBER = { s: 26, l: 50, a: 0.8 };
/** the lip of the stencil: a faint light edge below and a dark one above, so that the digits look pressed into the plaster */
export const WALL_NUMBER_EDGE = { light: "rgba(255, 255, 255, 0.12)", dark: "rgba(0, 0, 0, 0.32)" };

export const hueOf = (numberOfFloors: number, floorNumber: number) => START_HUE + (numberOfFloors > 1 ? (MAX_HUE / (numberOfFloors - 1)) * floorNumber : 0);

type Floor = { numberOfFloors: number; floorNumber: number };
const paint = ({ numberOfFloors, floorNumber }: Floor, c: { s: number; l: number; a: number }) =>
    `hsla(${hueOf(numberOfFloors, floorNumber)}, ${c.s}%, ${c.l}%, ${c.a})`;

export const floorColor = (f: Floor) => paint(f, WALL);
export const floorEdgeColor = (f: Floor) => paint(f, WALL_EDGE);
export const floorNumberColor = (f: Floor) => paint(f, WALL_NUMBER);
