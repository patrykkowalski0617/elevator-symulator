// Small events between the game and its interface (the game never imports a component).
/** the player asked for the skill "send a car" while it is still recharging: the bar of the skill lights up for a moment */
export const SKILL_WAIT_EVENT = "lift-skill-wait";
/** the player sent a car to a floor where one already stands (detail: { car }): that car lights up yellow, it is already there */
export const CAR_HERE_EVENT = "lift-car-here";
/** the player clicked a broken car (detail: { car }): a blue flash on it, the call has gone out */
export const CAR_CALL_EVENT = "lift-car-call";
/** the test lab says something later, when what it asked for has come about (detail: { text, tone }): the game shows it as a message */
export const LAB_TOAST_EVENT = "lift-lab-toast";
