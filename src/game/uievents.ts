// Small events between the game and its interface (the game never imports a component).
/** the player asked for the skill "send a car" while it is still recharging: the bar of the skill lights up for a moment */
export const SKILL_WAIT_EVENT = "lift-skill-wait";
/** the player sent a car to a floor where one already stands (detail: { car }): that car lights up yellow, it is already there */
export const CAR_HERE_EVENT = "lift-car-here";
/** the engineer is called to a broken car (detail: { car }): the green card of the call lies over it while his phone rings (CallCard.tsx) */
export const CAR_CALL_EVENT = "lift-car-call";
/** when each car called (performance.now()): the card that is drawn a little later catches up with the ring, which started at once */
export const callAt: { [car: number]: number } = {};
/** a car calls the engineer: right after the ring has been started (play("engineer")) */
export const callCar = (car: number) => {
    callAt[car] = performance.now();
    window.dispatchEvent(new CustomEvent(CAR_CALL_EVENT, { detail: { car } }));
};
/** the test lab says something later, when what it asked for has come about (detail: { text, tone }): the game shows it as a message */
export const LAB_TOAST_EVENT = "lift-lab-toast";
