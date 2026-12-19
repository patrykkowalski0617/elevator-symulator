// The look of the interface: the control panel of an elevator. The colors themselves live in src/palette.ts (one place for all colors).
import { T } from "../../palette";
export { T };

// body text, and the narrow DIN-like face of elevator panels for numbers and titles (falls back to the system face)
export const BODY = '"Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", sans-serif';
export const DISPLAY = 'Bahnschrift, "DIN Alternate", "Roboto Condensed", "Segoe UI", system-ui, sans-serif';

// ---- the base that every header, footer, chip and button keeps to ---------------------------------------------------------------
// No other size, gap, radius or text size is used in the bars and their controls: pick from these.
/** spacing: gaps, paddings, margins (px) */
export const SP = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24 };
/** corner radius: sm for readouts, meters and tags, md for buttons and chips, lg for panels and sheets */
export const R = { sm: 6, md: 10, lg: 14 };
/** text: xs tags, sm secondary text, md the body of the controls, base the body of a card, lg numbers, xl/h2/h1 titles */
export const FS = { xs: 11, sm: 12, md: 13, base: 14, lg: 16, xl: 20, h2: 22, display: 30, h1: 34 };
/** heights: a readout (the difficulty, the clock, the coins), a control you press (button, chip, icon), a big touch target */
export const H = { readout: 28, control: 36, touch: 44 };
/** the phone: one bar on top (the player looks at one place): a thin strip with the difficulty, the gauges with the clock, then the
 *  buttons; nothing at the bottom, so that the building gets the rest */
const STRIP = SP[4] + 2;
export const BAR = { meter: 20, strip: STRIP, top: STRIP + SP[2] * 3 + 20 + H.control, bottom: 0 };
