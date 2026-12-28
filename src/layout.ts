// Geometry shared by the shafts and the people walking into / out of the cars.
// Nobody cares what happens inside a car, so cabins are as narrow as four
// people standing close together allow.
/** width of one shaft, px: on a phone narrower, the more cars the narrower (four riders at 5 px each still fit into 30) */
export const carW = (): number =>
    typeof window !== "undefined" && window.innerWidth <= 820 ? (fleet.cars >= 4 ? 30 : fleet.cars === 3 ? 34 : 38) : 44;
/** how many cars the game's building has (set by the building of the game, not by the small ones of the catalog): the more of them, the narrower a shaft on a phone */
export const fleet = { cars: 2 };
/** distance between two riders, px: on a phone the riders crowd closer, the same four fit into the same cabin */
export const slot = (): number => (typeof window !== "undefined" && window.innerWidth <= 820 ? 5 : 8);
/** the widest the building gets on a desktop, px: on a wide screen it does not spread, the panels come to it */
export const BUILDING_MAX_W = 640;
/** which lobby has the wall outlet: the right one, unless only the right one has windows (a narrow lobby): then the left, so that the two never crowd each other.
 *  Set by the floors, which know how much room they have; read by the people who walk there. */
export const socketSide = { left: false };
export const SOCKET_LEFT = 56; // px from the left wall of the left lobby
export const CAR_PAD = 3; // first rider's offset inside the cabin, px
/** the ink of the drawing: the outline of every person and whatever in the scene names no color of its own. The building sets it on its root
 *  and a portrait on its frame, so that a person looks the same in the game, in the catalog and on a card. */
export const INK = "#000";

/** the desktop: a bar on top, the building always in the middle and the shop panel beside it (DESK_GAP away); only when the window is too narrow
 *  for both does the building shift left so that the panel still fits */
export const DESK_BAR = 98; // px, the height of the bar on top: the phone's bar (BAR.top in game/theme.ts)
export const DESK_PANEL_W = 270; // the narrowest the shop gets (a narrow window): the building's width is counted with this
export const DESK_PANEL_MAX_W = 320;
/** how far left of the middle the building stands when the shop is beside it, px */
export const DESK_SHIFT = 50;
export const DESK_GAP = 40; // the least room between the building and the panel, px (a narrow window)
/** the width of the building on a desktop (css) */
export const DESK_BW = `clamp(560px, calc(100vw - ${DESK_PANEL_W + DESK_GAP + 28}px), ${BUILDING_MAX_W}px)`;
/** the room between the building and the panel (css): on a wide screen it grows with the free space beside the centered building (70% of it, at most 180px) */
export const DESK_GAP_CSS = `clamp(${DESK_GAP}px, calc((100vw - ${DESK_BW}) / 2 * 0.7 - ${DESK_PANEL_W}px * 0.7), 180px)`;
/** the width of the shop (css): up to DESK_PANEL_MAX_W, as far as the window has room for it beside the building */
export const DESK_PANEL_CSS = `clamp(${DESK_PANEL_W}px, calc(100vw - ${DESK_BW} - ${DESK_GAP + 28}px), ${DESK_PANEL_MAX_W}px)`;
/** where the building (and the bar's content) starts, from the left edge of the window: with the shop beside it (it is set to the one of the two
 *  by the page, see DeskVars in game/GameStyled.tsx) */
export const DESK_X = "var(--desk-x)";
export const DESK_X_SHOP = `max(14px, min(calc((100vw - ${DESK_BW}) / 2 - ${DESK_SHIFT}px), calc(100vw - ${DESK_BW} - ${DESK_GAP_CSS} - ${DESK_PANEL_CSS} - 14px)))`;
/** the start screen has no shop: the building stands in the middle */
export const DESK_X_ALONE = `max(14px, calc((100vw - ${DESK_BW}) / 2))`;
/** the room above the building on a desktop: the bar, the roof and the notification on it */
export const DESK_TOP = DESK_BAR + 62;
/** the width of the building, the gap and the shop together (css) */
export const DESK_GROUP = `calc(${DESK_BW} + ${DESK_GAP_CSS} + ${DESK_PANEL_CSS})`;
