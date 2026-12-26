// THE SMALL DRAWINGS OF THE THINGS: a piece of SVG as the background of an element (one picture, painted once: cheaper than a pile of shadows and gradients).
// The numbers are pixels of the game, so a line of 0.5 is half a pixel: seen on a big screen and in the lists, soft on a small one.

/** `body` (the inside of an SVG) as a CSS picture; the window on it starts at x, y and is w by h */
export const svgUrl = (x: number, y: number, w: number, h: number, body: string): string =>
    `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}">${body}</svg>`).replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29")}")`;

/** the size and the background of an element that is this picture and nothing else */
export const svgBox = (x: number, y: number, w: number, h: number, body: string): string => `
    width: ${w}px;
    height: ${h}px;
    background: ${svgUrl(x, y, w, h, body)} 0 0 / 100% 100% no-repeat;
`;

/** a metal bucket 8 px wide: its rim is at y, the handle stands up over it, the bottom is 8 px lower */
export const bucketArt = (x: number, y: number, fill: string, handle = true): string =>
    `<g transform="translate(${x} ${y})">` +
    (handle ? `<path d="M0.4 0.8 Q4 -6 7.6 0.8" fill="none" stroke="#4d545d" stroke-width="0.6"/>` : "") +
    `<path d="M0 0.8 H8 L7 8 H1 Z" fill="#a3aab3" stroke="#4d545d" stroke-width="0.5" stroke-linejoin="round"/>` +
    `<path d="M0.55 4.6 H7.45" stroke="#6d747e" stroke-width="0.6"/>` +
    `<path d="M1.7 2.4 L2.3 7.2" stroke="#fff" stroke-opacity="0.45" stroke-width="0.7"/>` +
    `<ellipse cx="4" cy="0.9" rx="4" ry="1.1" fill="${fill}" stroke="#4d545d" stroke-width="0.4"/>` +
    `</g>`;

/** a string mop: the wooden pole down from y, a blue clamp, and a thick bunch of cotton strings that spread out over the floor (x: the pole, bottom: the floor) */
export const mopArt = (x: number, y: number, bottom: number): string => {
    const top = bottom - 7.5; // where the strings start
    const ends = [-5, 5, -3.2, 3.2, -1.1, 1.1];
    const string = (dx: number, width: number, color: string) =>
        `<path d="M${x + dx * 0.25} ${top + 0.8} C${x + dx * 0.7} ${top + 2.5} ${x + dx} ${top + 4} ${x + dx} ${bottom - 1 - Math.abs(dx) * 0.12}" stroke="${color}" stroke-width="${width}"/>`;
    return (
        `<rect x="${x - 0.9}" y="${y}" width="1.8" height="${top - y}" rx="0.5" fill="#c1924a" stroke="#6b4a1e" stroke-width="0.4"/>` +
        `<g fill="none" stroke-linecap="round">` +
        ends.map(d => string(d, 2.5, "#6e7780")).join("") +
        ends.map((d, i) => string(d, 1.7, i % 4 < 2 ? "#d5dade" : "#f4f3ec")).join("") +
        `</g>` +
        `<rect x="${x - 2.2}" y="${top - 0.8}" width="4.4" height="2" rx="0.6" fill="#2e7fc4" stroke="#174a78" stroke-width="0.4"/>`
    );
};

const WHEEL = (x: number, y: number, r: number): string =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#26262c"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="#e2e5ea"/>`;

// ---- held by the people; the coordinates are those of the box of the head (the body is 2..12 across, 14..37 down) ----
export const ART = {
    /** the painter's bucket of red paint and his brush, the bristles up, red at the tip */
    paint:
        bucketArt(-6.5, 23, "#d32f2f") +
        `<path d="M-5.4 24 V27 Q-4.9 27.8 -4.4 27 V25.2 Q-3.9 25.9 -3.4 25.2 V24 Z" fill="#d32f2f"/>` +
        `<g transform="rotate(16 14 26)" stroke-width="0.4" stroke-linejoin="round">` +
        `<path d="M13.2 24.5 H14.8 L15.1 31 Q14 32.2 12.9 31 Z" fill="#b9833c" stroke="#6b4a1e"/>` +
        `<path d="M11.4 21.4 L11.1 17.2 Q14 15.4 16.9 17.2 L16.6 21.4 Z" fill="#ecd9a6" stroke="#8a6d33"/>` +
        `<path d="M11.25 19 L11.1 17.2 Q14 15.4 16.9 17.2 L16.75 19 Q15.6 19.9 14.6 19.1 Q13.4 20.2 12.6 19.1 Z" fill="#d32f2f" stroke="#8e1b1b"/>` +
        `<rect x="11.1" y="21.2" width="5.8" height="3.2" rx="0.5" fill="#cdd3d9" stroke="#59616b"/>` +
        `<path d="M11.3 22.8 H16.7" stroke="#8b939c"/>` +
        `</g>`,
    /** the plumber's toolbox and his open-ended wrench */
    plumber:
        `<path d="M-4.8 23.4 V21.3 H-0.2 V23.4" fill="none" stroke="#2f3238" stroke-width="0.9"/>` +
        `<rect x="-6.6" y="23.2" width="8.2" height="6.6" rx="0.8" fill="#d13232" stroke="#6e1717" stroke-width="0.5"/>` +
        `<path d="M-6.4 25.4 H1.4" stroke="#6e1717" stroke-width="0.5"/>` +
        `<rect x="-3.3" y="24.6" width="1.6" height="1.8" rx="0.3" fill="#f2c14e" stroke="#7d5c12" stroke-width="0.3"/>` +
        `<path d="M-5.6 27.9 H0.6" stroke="#fff" stroke-opacity="0.3" stroke-width="0.6"/>` +
        `<g transform="rotate(14 14 24)">` +
        `<path fill-rule="evenodd" d="M11 15.4 A3.5 3.5 0 0 0 12.9 21 V26.6 A2.2 2.2 0 1 0 15.1 26.6 V21 A3.5 3.5 0 0 0 17 15.4 L15.4 16.6 V18.4 H12.6 V16.6 Z M14 27.7 A0.9 0.9 0 1 1 14 29.5 A0.9 0.9 0 1 1 14 27.7 Z" fill="#dfe3e8" stroke="#3f464f" stroke-width="0.55" stroke-linejoin="round"/>` +
        `<path d="M14 21.5 V26" stroke="#8d96a0" stroke-width="0.6"/>` +
        `</g>`,
    /** the shopping: a paper bag with a baguette and greens, a yellow one with handles */
    shopping:
        `<path d="M5 21 L6 16.6" stroke="#7d5220" stroke-width="2.1" stroke-linecap="round"/><path d="M5 21 L6 16.6" stroke="#e0a552" stroke-width="1.4" stroke-linecap="round"/>` +
        `<circle cx="2" cy="19.8" r="1.3" fill="#4caf50" stroke="#245c27" stroke-width="0.3"/><circle cx="3.5" cy="19.2" r="1.3" fill="#6cc46f" stroke="#245c27" stroke-width="0.3"/>` +
        `<path d="M0.8 20.3 H6.4 L6.1 28.6 H1.1 Z" fill="#c9935e" stroke="#6b4522" stroke-width="0.5" stroke-linejoin="round"/>` +
        `<path d="M1.1 21.9 H6.2 M2.1 22.4 V28.2" stroke="#8d5f33" stroke-width="0.4"/>` +
        `<path d="M8.7 21 C8.7 17.4 11.9 17.4 11.9 21" fill="none" stroke="#7a5f17" stroke-width="0.7"/>` +
        `<path d="M7.5 20.6 H13.1 L13.4 28.6 H7.2 Z" fill="#ecc653" stroke="#7a5f17" stroke-width="0.5" stroke-linejoin="round"/>` +
        `<circle cx="10.3" cy="24.6" r="1.6" fill="#d1433a"/>`,
    /** the parcel: brown board, the tape, the address and the arrow that says which side is up */
    parcel:
        `<rect x="0.3" y="17.3" width="13.4" height="10.4" rx="0.4" fill="#cf9e62" stroke="#6b4a22" stroke-width="0.6"/>` +
        `<rect x="6" y="17.6" width="2" height="9.8" fill="#f0e2c4"/><path d="M0.6 19 H13.4" stroke="#a87b45" stroke-width="0.4"/>` +
        `<rect x="8.8" y="22.6" width="4" height="3.8" fill="#fff" stroke="#9a8a70" stroke-width="0.3"/><path d="M9.4 23.8 H12.2 M9.4 25.1 H11.4" stroke="#444" stroke-width="0.45"/>` +
        `<path d="M3 26 V22 M1.8 23.2 L3 21.8 L4.2 23.2" fill="none" stroke="#7a4b24" stroke-width="0.6"/>`,
    /** the cart, from the left top corner of its own box: the handle by the person, a taped box on the platform, two wheels */
    cart:
        `<path d="M0.2 1.2 H2.2 V16" fill="none" stroke="#7d8690" stroke-width="1"/><path d="M0 1.2 H1.9" stroke="#26262c" stroke-width="1.5" stroke-linecap="round"/>` +
        `<rect x="3.2" y="3.4" width="12.4" height="11.8" rx="0.4" fill="#b98550" stroke="#5c3d1f" stroke-width="0.6"/>` +
        `<rect x="8.4" y="3.7" width="2" height="11.2" fill="#e8d6b0"/><path d="M3.5 5.4 H15.3" stroke="#8a5f34" stroke-width="0.4"/>` +
        `<rect x="11.2" y="10.2" width="3.4" height="3.4" fill="#f7f4ea"/><path d="M11.8 11.3 H14 M11.8 12.5 H13.4" stroke="#444" stroke-width="0.4"/>` +
        `<path d="M5.8 13 V9.4 M4.7 10.5 L5.8 9.2 L6.9 10.5" fill="none" stroke="#5c3d1f" stroke-width="0.6"/>` +
        `<rect x="1.6" y="15.2" width="15" height="1.4" rx="0.5" fill="#59616b" stroke="#2f343a" stroke-width="0.3"/>` +
        WHEEL(4.2, 18.1, 1.8) + WHEEL(13.8, 18.1, 1.8),
    /** the stroller, from the left top corner of its basket: the handle to the parent, the folding hood, a baby that looks out, two wheels */
    stroller:
        `<path d="M1 1 L-1.6 -4.2 L-2.6 -4" fill="none" stroke="#59616b" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M2.6 9.6 L5 6 M9.4 9.6 L7 6" stroke="#59616b" stroke-width="0.8"/>` +
        `<circle cx="8.3" cy="-0.8" r="2.1" fill="#fcd21c" stroke="#4a3a05" stroke-width="0.4"/><circle cx="8.3" cy="-1.1" r="0.35" fill="#222"/><circle cx="9.5" cy="-1.1" r="0.35" fill="#222"/>` +
        `<path d="M0 0.4 H12 C12 5 9.5 8 6 8 C2.5 8 0 5 0 0.4 Z" fill="#eba6bd" stroke="#83405a" stroke-width="0.5"/>` +
        `<path d="M0 0.4 V-0.6 A6 6 0 0 1 6.6 -6 V0.4 Z" fill="#cc7a97" stroke="#83405a" stroke-width="0.5" stroke-linejoin="round"/>` +
        `<path d="M6.4 0.2 L1.6 -3.8 M6.4 0.2 L3.8 -5.5" stroke="#83405a" stroke-width="0.4"/><path d="M0.6 2.2 H11.4" stroke="#fff" stroke-opacity="0.6" stroke-width="0.6"/>` +
        WHEEL(2.6, 9.6, 2.3) + WHEEL(9.4, 9.6, 2.3),
    /** the watering can, from the left top corner of its body: two handles, a long spout with a rose */
    can:
        `<path d="M0.6 1.4 C-3 0.6 -3 5.4 0.2 5" fill="none" stroke="#235a43" stroke-width="0.9"/><path d="M1 1 C1.6 -2.4 5.4 -2.4 6 1" fill="none" stroke="#235a43" stroke-width="0.8"/>` +
        `<path d="M6.4 4.6 L10.6 0.6" stroke="#1c4433" stroke-width="1.9"/><path d="M6.4 4.6 L10.6 0.6" stroke="#4aa27c" stroke-width="1.2"/>` +
        `<path d="M9.6 -0.6 L11.8 1.8" stroke="#1c4433" stroke-width="1.6" stroke-linecap="round"/><path d="M9.8 -0.4 L11.6 1.6" stroke="#8fd0b3" stroke-width="0.8" stroke-linecap="round"/>` +
        `<path d="M0.4 0.8 H6.6 L7.1 6.6 H-0.1 Z" fill="#4aa27c" stroke="#1c4433" stroke-width="0.5" stroke-linejoin="round"/>` +
        `<path d="M0.2 4.9 H6.9" stroke="#2c7154" stroke-width="0.5"/><path d="M1.7 2 L1.5 4.2" stroke="#fff" stroke-opacity="0.5" stroke-width="0.7"/>`,
    /** the yellow folding sign of a wet floor: an exclamation mark over a wave of water */
    wetFloor:
        `<path d="M8 1.4 L11.6 14.7 H9.4 L6.6 2 Z" fill="#c79a00" stroke="#6b5200" stroke-width="0.4" stroke-linejoin="round"/>` +
        `<path d="M3.2 0.4 H7.2 L10 14.7 H8.2 L7.9 13.2 H2.5 L2.2 14.7 H0.4 Z" fill="#ffd21f" stroke="#6b5200" stroke-width="0.5" stroke-linejoin="round"/>` +
        `<path d="M4.4 2.6 H6 L5.7 7 H4.7 Z" fill="#1d1d1d"/><circle cx="5.2" cy="8.4" r="0.8" fill="#1d1d1d"/>` +
        `<path d="M2.6 11.2 Q3.5 10 4.4 11.2 T6.2 11.2 T8 11.2" fill="none" stroke="#1976c5" stroke-width="0.9"/>`,
    /** the gold key of the VIP plate, all of it on the plate */
    vipKey:
        `<circle cx="4.5" cy="3.4" r="1.9" fill="none" stroke="#ffd27a" stroke-width="1.1"/><path d="M4.5 5.2 V10.6 M4.5 8 H6.5 M4.5 10.1 H6.9" fill="none" stroke="#ffd27a" stroke-width="1.1"/>`
};

// ---- the lines over a thing that has a color of its own (var(--c)): only dark and light, so that they go with every color ----
export const LINES = {
    backpack:
        `<rect x="0.25" y="0.25" width="4.5" height="8.5" rx="1.8" fill="none" stroke="#000" stroke-opacity="0.6" stroke-width="0.5"/>` +
        `<path d="M0.4 3 Q2.5 4.4 4.6 3" fill="none" stroke="#000" stroke-opacity="0.55" stroke-width="0.5"/><rect x="2" y="3" width="1" height="1.4" fill="#f2d58a"/>` +
        `<rect x="1" y="5" width="3" height="2.7" rx="0.6" fill="#fff" fill-opacity="0.28" stroke="#000" stroke-opacity="0.5" stroke-width="0.4"/>`,
    satchel:
        `<rect x="0.25" y="0.25" width="6.5" height="4.5" rx="0.8" fill="none" stroke="#000" stroke-opacity="0.6" stroke-width="0.5"/>` +
        `<path d="M0.4 0.5 L0.9 2.7 H6.1 L6.6 0.5" fill="#000" fill-opacity="0.16" stroke="#000" stroke-opacity="0.5" stroke-width="0.4"/><rect x="2.9" y="2" width="1.2" height="1.4" rx="0.2" fill="#f2d58a" stroke="#6b5200" stroke-width="0.25"/>`,
    suitcase:
        `<rect x="0.25" y="0.25" width="6.5" height="7.5" rx="0.9" fill="none" stroke="#000" stroke-opacity="0.6" stroke-width="0.5"/>` +
        `<path d="M2.1 0.6 V7.4 M3.5 0.6 V7.4 M4.9 0.6 V7.4" stroke="#000" stroke-opacity="0.3" stroke-width="0.5"/><path d="M1 0.8 V7" stroke="#fff" stroke-opacity="0.4" stroke-width="0.5"/>`
};
