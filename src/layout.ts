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
/** which lobby has the wall socket: the right one, unless only the right one has windows (a narrow lobby): then the left, so that the two never crowd each other.
 *  Set by the floors, which know how much room they have; read by the people who walk there. */
export const socketSide = { left: false };
export const SOCKET_LEFT = 56; // px from the left wall of the left lobby
export const CAR_PAD = 3; // first rider's offset inside the cabin, px
/** the ink of the drawing: the outline of every person and whatever in the scene names no colour of its own. The building sets it on its root
 *  and a portrait on its frame, so that a person looks the same in the game, in the catalog and on a card. */
export const INK = "#000";

/** the desktop: a bar on top, the building a little to the left of the middle and the shop panel beside it, the two together centred */
export const DESK_BAR = 98; // px, the height of the bar on top: the phone's bar (BAR.top in game/theme.ts)
export const DESK_PANEL_W = 270;
export const DESK_GAP = 40; // between the building and the panel
/** the width of the building on a desktop (css) */
export const DESK_BW = `clamp(560px, calc(100vw - ${DESK_PANEL_W + DESK_GAP + 28}px), ${BUILDING_MAX_W}px)`;
/** where the building (and the bar's content) starts, from the left edge of the window: with the shop beside it (it is set to the one of the two
 *  by the page, see DeskVars in game/GameStyled.tsx) */
export const DESK_X = "var(--desk-x)";
export const DESK_X_SHOP = `max(14px, calc((100vw - ${DESK_BW} - ${DESK_GAP}px - ${DESK_PANEL_W}px) / 2))`;
/** the start screen has no shop: the building stands in the middle */
export const DESK_X_ALONE = `max(14px, calc((100vw - ${DESK_BW}) / 2))`;
/** the room above the building on a desktop: the bar, the roof and the notification on it */
export const DESK_TOP = DESK_BAR + 62;
/** the width of the building, the gap and the shop together (css) */
export const DESK_GROUP = `calc(${DESK_BW} + ${DESK_GAP}px + ${DESK_PANEL_W}px)`;
