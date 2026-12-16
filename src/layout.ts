// Geometry shared by the shafts and the people walking into / out of the cars.
// Nobody cares what happens inside a car, so cabins are as narrow as four
// people standing close together allow.
export const CAR_W = 44; // width of one shaft, px
/** distance between two riders, px: on a phone the riders crowd closer, the same four fit into the same cabin */
export const slot = (): number => (typeof window !== "undefined" && window.innerWidth <= 820 ? 5 : 8);
export const CAR_PAD = 3; // first rider's offset inside the cabin, px
