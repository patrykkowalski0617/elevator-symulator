// The cabin is only a little taller than a person (a person is about 37 px tall). On a tall floor the doors and the
// cabin stand on the floor and the wall above them is a lintel with the lamp; on a very low floor the doors take
// at most 90% of it. Everything that sits on the doors or over them is measured from here.
export const CAB_PX = 61;
export const CAB_H = `min(90%, ${CAB_PX}px)`;
// from the top of the floor down to the top of the doors
export const DOOR_TOP = `calc(100% - min(90%, ${CAB_PX}px))`;
