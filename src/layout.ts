// Geometry shared by the shafts and the people walking into / out of the cars.
// Nobody cares what happens inside a car, so cabins are as narrow as four
// people standing close together allow.
/** width of one shaft, px: on a phone narrower, so that four of them leave the lobbies room (four riders at 5 px each still fit) */
export const carW = (): number => (typeof window !== "undefined" && window.innerWidth <= 820 ? 38 : 44);
/** distance between two riders, px: on a phone the riders crowd closer, the same four fit into the same cabin */
export const slot = (): number => (typeof window !== "undefined" && window.innerWidth <= 820 ? 5 : 8);
/** the widest the building gets on a desktop, px: on a wide screen it does not spread, the panels come to it */
export const BUILDING_MAX_W = 640;
export const CAR_PAD = 3; // first rider's offset inside the cabin, px
/** the ink of the drawing: the outline of every person and whatever in the scene names no colour of its own. The building sets it on its root
 *  and a portrait on its frame, so that a person looks the same in the game, in the catalog and on a card. */
export const INK = "#000";
