// WHAT STANDS IN FRONT OF WHAT. Every z-index of the game is a name from this file; a bare number anywhere else fails the test (layers.test.ts).
//
// Adding something new? Ask where it IS, and take that name:
//   it hangs on the wall or is part of it (a box, a sheet, a lamp, a crack) ... BUILDING.wall        people walk in front of it
//   it stands on the floor by the wall (a plant, a tree, a puddle) ........... BUILDING.onFloor     people walk in front of it
//   it is put down in front of the people (a bucket, a sign, a ladder) ....... BUILDING.inFront
//   it is somebody of the staff at work ...................................... BUILDING.staff
//   it is a word or a sign to the player that must be read ................... BUILDING.symbol, BUILDING.prompt (the bubbles: sayOrder.ts)
//   it is worn or held by a person ........................................... PERSON
//   it is inside a cabin ..................................................... CABIN
//   it is a window, a bar or a message over the whole game ................... PAGE
// Nothing fits: add a name here, in its place in the order.
//
// A z-index is compared only inside one stacking context, so there is one scale for each: numbers of two different scales say nothing about
// each other. A thing on the wall must not hold a part that goes above the people if it has a z-index (or a transform, an opacity) of its own:
// that would shut the part in with it (see FuseBox.tsx).
// Equal numbers are drawn in the order of the JSX: that is why the people are the last thing in Floor.tsx.

/** the whole page (position: fixed) */
export const PAGE = {
    landscape: -1,
    powerStrip: 29, // the gray strip of a power cut
    lab: 40,
    flyers: 45, // birds, planes, the UFO
    panels: 50, // the side panels on a computer
    topBarDesk: 60, // on a computer the windows cover the bar...
    messages: 70,
    window: 80, // the menu, the catalog
    lesson: 84,
    topBar: 85, // ...on a phone the bars stay above them
    bottomBar: 86,
    sheetShade: 87,
    sheet: 88,
    asleep: 94, // Bedtime: the dark that falls over the whole page when the tower goes to sleep
    windowFull: 95, // a window over the whole phone
    meter: 100000, // the frame meter of the performance tests
    devBadge: 100001 // the badge of the developer version: over everything, always the highest
};

/** the building (BuildingStyled): the lobbies and the shafts share this one scale */
export const BUILDING = {
    backdrop: -1, // the painted wall of the floors
    wall: 0, // what is on the wall, and the shafts with their doors
    wallMark: 1, // the stain and the hole: over the other things on the wall
    onFloor: 1, // plants, puddles, the Christmas tree: behind the people
    people: 1, // later in the JSX than the two above, so in front of them
    boarding: 2, // + how late he got in: from here up
    inFront: 2, // buckets, the wet floor sign, the ladder, falling drops
    alarm: 2, // the red light over a floor with its people
    staff: 3, // the concierge, the caretaker, the painter, and what they put down (the bucket of the plumber)
    carSigns: 3, // what the riders say, in front of the doors
    visitors: 4, // the running cat, the cat lady
    lifted: 5, // the guest the player holds
    symbol: 7, // hearts that go up
    routes: 8, // the gardener's walk through the whole house
    flash: 9, // the light round something new
    prompt: 11, // what the player should do now
    brokenCar: 11, // the striped sign
    garland: 11, // the Christmas lights: under the bubbles
    speech: 12, // the bubbles: SPEECH_SPAN layers from here, and then SPEECH_PRIORITY_SPAN for a quarrel
    dogWalker: 13,
    star: 13, // "a car is on its way"
    eggBubble: 37, // the bubble of the easter egg: over the other bubbles
    snowdrift: 38,
    newFloor: 39, // a new floor coming down from the sky onto the roof (FloorDrop), in front of the roof
    repairing: 40 // the engineer in front of the broken car
};
export const SPEECH_SPAN = 16;
export const SPEECH_PRIORITY_SPAN = 6;

/** inside a moving cabin (CarSlot) */
export const CABIN = {
    smell: 0,
    light: 1,
    doors: 2,
    riders: 2, // + how late they got in: from here up
    panel: 4, // the buttons, the bands, the chevrons
    buzzer: 5,
    glow: 6
};

/** inside the overlay of a car (CarOverlay): the sign of a broken car */
export const CAR_SIGN = { stripes: 5, progress: 6, call: 7 }; // call: the green card of a call to the engineer, over the stripes

/** inside one person */
export const PERSON = {
    trail: -1, // behind the body: the cloud he leaves
    face: -1, // behind everything put on the head
    held: 1, // in the hands, and the clothes over the body
    worn: 2, // hats, headphones, bags, a wheelchair
    inFront: 3, // glasses, a scarf, a cup
    effect: 4, // the water, a cloud
    lifted: 5,
    speech: 6,
    bark: 30
};

/** the sashes of a window on the wall */
export const SASH = { lower: 1, upper: 2 };

/** the small pictures of the building in the catalog */
export const PREVIEW = { sky: 0, flyers: 3, badge: 5 };

/** inside one panel or one button */
export const PANEL = {
    label: 1, // the words on a meter
    garland: 2,
    head: 2, // the head that sticks while the list scrolls
    stickyWeather: 4,
    stickyStage: 5,
    stickyTop: 6,
    coins: 30
};
