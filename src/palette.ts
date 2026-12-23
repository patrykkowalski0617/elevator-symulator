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
// Hue runs from egg yellow (ground floor, the yellow of the emoji faces as the screen shows them: #fad514, hue 50) through green, blue and
// violet to magenta (top floor) and stops there, so the top floor never looks like the ground floor again.
const START_HUE = 50;
const MAX_HUE = 270; // the span of the rainbow: 50 -> 320

/** how a wall is painted: the hue of the floor, muted and dark, opaque (a see-through wall let the gray backdrop through and turned every floor gray) */
export const WALL = { s: 40, l: 30, a: 1 };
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

// ---- the people: the color of the floor they ride to -----------------------------------------------------------------------------
// Exactly the hue of the wall of their floor (the same place on the color wheel), only saturated: the wall is pale, the person is vivid.
export const PERSON = { s: 85, l: 50 };

/** the color of a person riding to a floor whose wall has this hue */
export const personColor = (wallHue: number): string => `hsl(${Math.round(wallHue)}, ${PERSON.s}%, ${PERSON.l}%)`;
