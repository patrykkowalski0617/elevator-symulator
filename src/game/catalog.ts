import { CYCLIST_ON } from "./curiosities";

// The catalog: everything the game can do, in categories. One simple rule: only what the player has seen is filled in; the rest are faded, empty cards (an entry is written down the
// moment it is met in a run: see markSeen in useHeartbeat.ts). The total in "12/98" tells how much there is still to find.
export type CatId = "people" | "behaviours" | "actions" | "upgrades" | "events" | "faces" | "xmas";

export const CATEGORIES: { id: CatId; name: string; icon: string }[] = [
    { id: "people", name: "People", icon: "🧍" },
    { id: "behaviours", name: "Behaviours", icon: "🎭" },
    { id: "actions", name: "Your actions", icon: "🖐" },
    { id: "xmas", name: "Christmas", icon: "🎄" },
    { id: "upgrades", name: "Upgrades", icon: "🛠" },
    { id: "events", name: "Events", icon: "⚡" },
    { id: "faces", name: "Emotions", icon: "😀" }
];

export interface Entry {
    id: string;
    cat: CatId;
    name: string;
    text: string; // how it works
    where: string; // when you meet it, or how to find it
    chance?: string; // how likely it is, with the real numbers
    hint?: string; // a riddle on the empty card, before it is seen
    needs?: string; // an action that is known only once this entry has been seen (you cannot calm a dog you have never met)
    stages?: { name?: string; text: string }[]; // a card that tells more every time: stage n is shown after n sightings (seen "id#n")
}

/** has the player seen it? What he does with his own hands (the actions) is known from the start: the rest is written down when he meets it */
export const isSeen = (e: { id: string; cat: string; needs?: string }, seen: { [id: string]: boolean } | undefined): boolean =>
    e.cat === "xmas" ? true : e.cat === "actions" ? !e.needs || !!(seen || {})[e.needs] : !!(seen || {})[e.id] || (SEEN_ALSO[e.id] || []).some(id => !!(seen || {})[id]);

// one card told by two sightings: the lamp scene ("bulb") is the inspector at work, so an old save that has only seen the lamp knows the card too
// the lost cat: the lady with her cat in her arms is the first trace of the story (the card is known, its episodes are not yet)
const SEEN_ALSO: { [id: string]: string[] } = { bowler: ["bulb"], cat: ["catlady"] };

/** the name and the text of a card with stages: the more sightings, the more it tells */
export const stageOf = (e: Entry, seen: { [id: string]: boolean } | undefined): { name: string; text: string } => {
    let n = 0;
    while (e.stages && n < e.stages.length && (seen || {})[e.id + "#" + (n + 1)]) {
        n++;
    }
    const st = e.stages && n > 0 ? e.stages[n - 1] : null;
    return { name: (st && st.name) || e.name, text: st ? st.text : e.text };
};

export const CATALOG: Entry[] = [
    // ---- people ----------------------------------------------------------
    {
        id: "guest",
        cat: "people",
        name: "Resident",
        text: "Lives in the tower, or visits somebody who does. Calls an elevator and waits. The body color is the floor they want, the bar over the head is their patience, the pink number is how many kind words they will still take (gray: too cross to listen). About half carry something of their own (a backpack, a bag, glasses, a suitcase, a badge), and the temperature dresses all of them, for everybody in the building has just come in or is about to go out: hats and scarves in the cold, sunglasses in the sun, a closed umbrella in the hand when it rains. No rain, snow or wind falls inside.",
        where: "Everywhere",
        chance: "Always: most of the crowd.",
        hint: "Most of the crowd. You meet them first."
    },
    {
        id: "vip",
        cat: "people",
        name: "VIP",
        text: "A gray suit with a red tie, a briefcase and very little patience. A VIP counts the whole trip, waiting plus riding: under 40 seconds pays a fat tip (about 20 coins) and a lot of points, over 75 seconds and the boss hears about it.",
        where: "From stage 2 (up to floor 5), 7:00-22:00",
        chance: "On average one every 60 seconds with top floor 6, 45 with top floor 8, 40 with top floor 10 and 35 with top floor 12.",
        hint: "Wears a tie and carries a briefcase."
    },
    {
        id: "late",
        cat: "people",
        name: "Latecomer",
        text: "Sprints for a car whose doors are already closing. Without Polite riders the doors shut in their face, and they do not forget it.",
        where: "Whenever a car opens its doors",
        chance: "28% every time a car opens, once the calm first 90 seconds are over.",
        hint: "Hold the door!"
    },
    {
        id: "wheelchair",
        cat: "people",
        name: "Wheelchair user",
        text: "Takes 2 of the 4 places and boards slowly. No stairs for them: when the wait runs out, they stay and complain.",
        where: "From 1:30 of play, 7:00-22:00",
        chance: "Guests with special needs come about every 20 seconds between rush hours (40 in a rush), shared between wheelchairs, strollers and, from 12 minutes, carts.",
        hint: "Never takes the stairs."
    },
    {
        id: "stroller",
        cat: "people",
        name: "Parent with a stroller",
        text: "Takes 2 places, boards slowly and cuts to the front of the line. Whoever was there first is not amused.",
        where: "From 1:30 of play, 7:00-20:00 (not after the baby's bedtime)",
        chance: "Shares the draw with wheelchairs and carts: about every 40 seconds between rush hours, rarer once carts join in.",
        hint: "Excuse me, coming through!"
    },
    {
        id: "cart",
        cat: "people",
        name: "Mover with a cart",
        text: "A cart of furniture: 3 of the 4 places, slow to board, and no stairs. Send it with a crowd and somebody stays behind.",
        where: "From stage 3 (up to floor 6), and on moving day; office hours, 8:00-18:00",
        chance: "A third of the guests with special needs: about one every minute between rush hours.",
        hint: "Takes three places and never apologises."
    },
    {
        id: "kid",
        cat: "people",
        name: "Naughty kid",
        text: "Gets in and presses four buttons at random. The dots in the corner of the cabin are the floors the car must now visit (one per floor, the top floors on top). A balloon high over his head and no remorse. Getting out, the kid sometimes lets go of the balloon: look up. A tap on a balloon in the sky pops it. The other things of the sky answer a tap too: a plane climbs away, a bird is startled, a flock scatters and gathers again, a bat turns back, and the flying saucer shoots off (sometimes with a balloon).",
        where: "From stage 3 (up to floor 6), 7:00-21:00 (in bed by nine)",
        chance: "About one every 70 seconds.",
        hint: "Small, quick, and fond of buttons."
    },
    {
        id: "tech",
        cat: "people",
        name: "Engineer",
        text: "Comes when you call him to a broken car: in a free car if there is one (the stairs when every car is down, or when no car has come for 15 seconds or so), then he walks to the doors of the broken one, stands in front of them and repairs it. A visit costs 10 coins, unless you have the maintenance contract. Then the car is his: he rides it non-stop to the ground floor and takes only people going that way. He never counts for the score, and the stairs are not a defeat for him.",
        where: "Every breakdown",
        chance: "Always, after every breakdown.",
        hint: "Hard hat, toolbox, no hurry."
    },

    {
        id: "elder",
        cat: "people",
        name: "Elderly guest",
        text: "Every run has its own regular, with a name and a home floor: off to the shops, back home again. Walks with a stick and takes almost twice as long on the doorstep, but waits half as long again before giving up. Can manage the stairs.",
        where: "From stage 1 or 2 (up to floor 4 or 5; the seed decides), 7:00-19:00 (home before dark)",
        chance: "A new visitor (the elderly regular or a apartment showing) about every 55 seconds after the opening; with both around, half and half.",
        hint: "Lives on the same floor every day. Never in a hurry."
    },
    {
        id: "tour",
        cat: "people",
        name: "The real estate agent",
        text: "An real estate agent with a clipboard and three buyers with cameras, all to the same floor: up from the lobby to see an apartment, or back down after it. They fill a car exactly; split them and the sale is in danger. The agent keeps them chatting, so they wait a little longer than most.",
        where: "From stage 2, 3 or 4 (up to floor 5, 6 or 7; the seed decides), 9:00-19:00",
        chance: "Shares the 55-second draw with the elderly regular.",
        hint: "Four people, one set of keys."
    },

    // ---- actions ---------------------------------------------------------
    {
        id: "priority",
        cat: "actions",
        name: "Send a car",
        text: "Right-click a floor. The car that can get there first goes straight there (a loaded one drops its riders first and picks nobody up), and a gold star marks the floor. The 12-second recharge starts when it arrives. Save it for a rush hour or for somebody on the brink.",
        where: "Right-click a floor"
    },
    {
        id: "cheer",
        cat: "actions",
        name: "Cheer somebody up",
        text: "Click a waiting person: a kind word gives back some patience. Two per person at most (the pink number). Push your luck and they scold, then curse.",
        where: "Click a person"
    },
    {
        id: "lift",
        cat: "actions",
        name: "Pick somebody up",
        text: "Press and drag somebody: they dangle in the air and no elevator can take them. Put them down and they are dizzy. Nobody likes being held for long.",
        where: "Press and drag a person"
    },
    {
        id: "callengineer",
        cat: "actions",
        name: "Call the engineer",
        text: "Click a broken car (the one with the yellow sign) to call the engineer. The sign follows the repair: called, on the way, repairing. With remote monitoring the car calls him by itself.",
        where: "Click a broken car",
        hint: "Something to do once something breaks.",
        needs: "breakdown"
    },
    {
        id: "fusebox",
        cat: "actions",
        name: "Reset the fuse box",
        text: "A power cut lasts until you click the fuse box: the gray box with the yellow high-voltage sign, high on the wall by the stairs of the ground floor. While the power is off it pulses, a yellow label says to click it, and the bar at the top says where it is. The click starts the sound of the power coming back (the drives wind up, the tubes flicker, a bell rings), and when it ends the lamps are on and the cars move again. Every second in the dark costs patience, so scroll down and click it fast.",
        where: "Click the fuse box on the ground floor, by the stairs",
        hint: "Something to do once the lights go out.",
        needs: "power"
    },
    {
        id: "expressstop",
        cat: "actions",
        name: "Switch an express stop",
        text: "Click the doors of the express car on any floor to add or drop that stop. A red lamp: it stops here. Hatched doors: it skips. The bar over the doors says how many people would use the stop.",
        where: "Click the doors of an express car",
        hint: "Some doors open only where you say.",
        needs: "express"
    },
    {
        id: "calmdog",
        cat: "actions",
        name: "Calm the dog",
        text: "Click the dog walker: the dog stops barking for half a minute. It is not a kind word: the owner's patience does not change, and while the dog is quiet a click does nothing.",
        where: "Click the dog walker",
        hint: "Good boy.",
        needs: "dogwalker"
    },
    // ---- upgrades (the prices come from the shop) ---------------------
    {
        id: "car",
        cat: "upgrades",
        name: "Extra car",
        text: "A new shaft with its own car: the strongest upgrade there is. Every car, the first one too, burns 17 coins a day of electricity.",
        where: "Shop",
        hint: "More shafts, more power bills."
    },
    {
        id: "doors",
        cat: "upgrades",
        name: "Faster door operators",
        text: "People get in and out 20% faster with every level. The doors get a trim to show it: silver, bright, gold.",
        where: "Shop",
        hint: "Faster in, faster out."
    },
    {
        id: "coffee",
        cat: "upgrades",
        name: "Lobby seating & coffee",
        text: "A bench and a coffee machine: first in the lobby, then on every third floor, then everywhere. Every level, everybody waits 15% longer, and whoever is about to give up goes for a coffee instead and comes back calm.",
        where: "Shop",
        hint: "A cup of patience."
    },
    {
        id: "music",
        cat: "upgrades",
        name: "Elevator music",
        text: "A speaker in every lobby, notes drifting out. Every level, missed cars and teasing sting 25% less.",
        where: "Shop",
        hint: "Ding, ding, ding."
    },
    {
        id: "sensor",
        cat: "upgrades",
        name: "Polite riders",
        text: "A small plaque: please hold the door. Riders wait for anybody still walking up to the car: no more latecomers left on the doorstep.",
        where: "Shop",
        hint: "Please hold the door."
    },
    {
        id: "indicator",
        cat: "upgrades",
        name: "Hall indicators",
        text: "Level 1: arrows over the doors, and people wait calmer once a car is on its way. Level 2: the floor of the nearest car. Level 3: the seconds until it arrives.",
        where: "Shop",
        hint: "Where is it now?"
    },
    {
        id: "maintenance",
        cat: "upgrades",
        name: "Maintenance contract",
        text: "A service closet in the lobby: the engineer is on site (there in 4 seconds instead of 14, and his visits are free: without a contract each one costs 10 coins) and breakdowns come less often. Level 2: he repairs in 6 seconds instead of 10, and breakdowns are rarer still. A contract is a subscription: 8 coins a day, 12 on level 2.",
        where: "Shop",
        hint: "Somebody on call."
    },
    {
        id: "parking",
        cat: "upgrades",
        name: "Group control",
        text: "Idle cars wait where the next calls will come from: in the lobby when people come home (15-18), upstairs when they leave for work (6-9), spread out the rest of the day. After a fire alarm they stay in the lobby until the crowd is back. A lamp per car in the lobby: amber moving, green parked, red broken.",
        where: "Shop",
        hint: "Cars that wait in the right place."
    },
    {
        id: "speed",
        cat: "upgrades",
        name: "High-speed drives",
        text: "Each of four levels adds a quarter to the top speed and the acceleration of every car (level 4: twice as fast). One blue chevron per level on every cabin. The express car keeps its own bonus on top.",
        where: "Shop",
        hint: "Faster. Faster still."
    },
    {
        id: "express",
        cat: "upgrades",
        name: "Express car",
        text: "The last car becomes the EXPRESS: it stops only in the lobby and on the floors you choose (the upper half to begin with). Click its doors on any floor to add or drop that stop: a red lamp means it stops, hatched doors mean it skips. The bar over its doors is demand: a long bar over hatched doors is a stop worth adding, no bar over a red lamp is a wasted one. Only people whose whole trip is on its stops ride it. Level 2: 50% faster, an orange label with a glint. Needs 2+ cars (3+ with the service elevator). Level 3: a second express car, a fast lane of its own starting with the lower half of the building (the first keeps the upper half); same rules, its own doors and demand bars. Needs 3+ cars (4+ with the service elevator). Level 4: the second one is 50% faster too.",
        where: "Shop; then the doors of the express car",
        hint: "Not every floor deserves a stop."
    },
    {
        id: "service",
        cat: "upgrades",
        name: "Service elevator",
        text: "The last ordinary car gets a yellow SERVICE band. Wheelchairs, strollers and furniture carts ride only in it, so they never block the other cars; with none of them waiting it carries everybody else. If it breaks down, the others stand in. Needs 3+ cars (4+ with two express cars): one ordinary car always stays.",
        where: "Shop",
        hint: "For wheels and furniture."
    },
    {
        id: "vipkey",
        cat: "upgrades",
        name: "VIP service key",
        text: "A key plate in the lobby. Waiting VIPs are served first, and a car carrying a VIP alone wears a gold VIP EXPRESS strip and runs non-stop.",
        where: "Shop",
        hint: "Suits go first."
    },

    {
        id: "engineer",
        cat: "upgrades",
        name: "Remote monitoring",
        text: "A broken car calls the engineer by itself as soon as it has dropped off its riders: no click needed. The maintenance contract still makes him faster. It is a subscription: 8 coins a day.",
        where: "Shop",
        hint: "The car calls for help by itself."
    },
    {
        id: "dispatcher",
        cat: "upgrades",
        name: "Dispatcher",
        text: "When your Send a car is ready and somebody is down to the last third of their patience, the dispatcher sends a car there for you. It uses your skill, so it never sends a second car while one is on its way. He is on the payroll: a salary of 12 coins a day.",
        where: "Shop",
        hint: "Somebody else's finger on the button."
    },
    {
        id: "concierge",
        cat: "upgrades",
        name: "Concierge",
        text: "A man in a suit walks the stairs to the floor where kind words are needed most (VIPs first, then the longest waits), waves at two people and cheers them up, then moves on. With nobody to cheer he waits in the lobby. In a fire alarm he walks down the stairs like everybody else; afterwards only sometimes does he go back to the guest he was on his way to, otherwise he picks a new one from the lobby. Level 2: almost twice as fast, four people a stop, and he dresses up: a low black hat. His kind words use up theirs, just like yours. He is on the payroll: a salary of 8 coins a day, 16 on level 2.",
        where: "Shop",
        hint: "A suit with a kind word."
    },
    {
        id: "picks",
        cat: "upgrades",
        name: "A strategy for every new floor",
        text: "Every night of the first six stages (up to floor 4 ... up to floor 9) a new floor is built, and the night screen offers three of seven strategies; you keep one for the rest of the game: patient tenants (+12% patience), higher rent (+15% pay), a forgiving building (15% less satisfaction lost), greased doors (10% faster boarding), a direct line (send a car twice as often), soundproofing (20% less bother), a gentle door sensor (held doors stay open 50% longer). Six a game; the seed decides which ones you are offered.",
        where: "The night screen, stages 1 to 6 (up to floor 4 ... up to floor 9)",
        hint: "A gift with every new floor."
    },

    // ---- events ----------------------------------------------------------
    {
        id: "flow",
        cat: "events",
        name: "Rush hours",
        text: "A day passes every four minutes; the clock in the top bar keeps the time. 6-9: everybody leaves for work and the crowd heads down to the lobby. 15-18: everybody comes home and heads up. In a rush hour the clock turns red. The last two stages (up to floor 9 and up to floor 10) have a quiet morning; the evening of stage 5 (up to floor 8) is the busiest of the game. A city house never quite sleeps: in the late evening and after midnight fewer people come, mostly home from a party or a late shift. From 2:00 nobody new comes in, the building empties, and at half past two the night closes the day. After dark the hall lamps come on.",
        where: "Always: watch the clock",
        chance: "Every day, again and again.",
        hint: "Tick, tock."
    },
    {
        id: "week",
        cat: "events",
        name: "Seven stages, seven heights",
        text: "A game has seven stages, one for every height of the tower: up to floor 4, then up to floor 5, and so on up to floor 10. A stage is one day of the clock. Get through it to the night: one star. Two if the satisfaction is at 50% or more at the end of the day, three at 75% or more; the top bar says where you stand. At one in the night the building is empty and the night screen closes the stage: its stars, the new floor, a strategy for the next stage, and a quiet hour for the shop. If the satisfaction hits zero or a lobby is overrun, the stage is lost and you play it again from the night before. Get through the last stage and the tower is complete: up to 21 stars. The next tower can be harder.",
        where: "Always: the top bar",
        chance: "Every game.",
        hint: "Floor by floor."
    },
    {
        id: "bedtime",
        cat: "events",
        name: "Bedtime mode",
        text: "A tower to fall asleep to, with a button of its own under Start. It is Easy with some things switched off: the satisfaction may fall to zero and climb back, and nothing is lost; no fire alarm, no power cut, no drill, no quarrels, nobody jumps over the railing, and no screen stops the play at night: the building empties, the floor is built by itself, the morning comes. The rush hours, the breakdowns, the shop and the tempers of the guests stay as they are. What there is more of: yawns (they are catching), a sleepwalker every night, the gardener every day. The nights are as long as in the far north: a long dusk and a short day, a little darker every day. The season and the weather are the ones you chose in the weather tab, only calmer (no lightning, no blizzard), and what hums, the rain, the wind and the snow, comes a little more often. The elevator music plays for free from the start and slows down by itself after 14 minutes. The tower grows for about half an hour, stands still for one more day, and when the last guest is home it goes to sleep.",
        where: "The menu, under Start",
        chance: "Whenever you want it; about 32 minutes.",
        hint: "Yaaawn."
    },
    {
        id: "growth",
        cat: "events",
        name: "The tower grows",
        text: "The builders come at night, when the building is empty: in the night of every stage but the last the owner adds one floor, from floor 4 up to floor 10 at the top, and you choose one of three strategies for it. New tenants move in, and new trouble moves in with them, one thing a stage: VIPs and breakdowns with floor 5, kids and furniture carts with floor 6, fire alarms with floor 7. Salaries, subscriptions and the electricity of the cars rise 18% with every floor above floor 4, and everything in the shop costs 8% of its first price more with every such floor (a taller tower is dearer to fit out, and it pays more rent too). A new shelf opens in the shop with every new floor, and the next level of an upgrade a minute after the one before. The first minute and a half of the game is always calm.",
        where: "The night of stages 1 to 6 (up to floor 4 ... up to floor 9)",
        chance: "Six times a game; then the tower is complete.",
        hint: "Up, and up."
    },
    {
        id: "overload",
        cat: "events",
        name: "Overload",
        text: "A full car, and a fifth person tries to squeeze in anyway. A red lamp flashes in the cabin and the doors stay open a couple of seconds longer.",
        where: "Full cars",
        chance: "At most once per stop: after one try everybody in that lobby has seen the car is full, and none of them tries again.",
        hint: "Room for one more?"
    },
    {
        id: "breakdown",
        cat: "events",
        name: "Breakdown",
        text: "No warning. The car finishes its last trip under a yellow LAST TRIP strip, then stops. Click it to call the engineer; the sign on it tells you how it goes. Without a contract he takes his time. Left alone, the car comes back by itself... eventually.",
        where: "From stage 2 (up to floor 5), with 2+ cars",
        chance: "Rare: about one every two and a half minutes (almost four with a maintenance contract, five at its level 2), once or twice a day. One car at a time, and never within a minute of a repair.",
        hint: "Everything breaks eventually."
    },
    {
        id: "alarm",
        cat: "events",
        name: "Fire alarm",
        text: "The hall lamps flash red on every floor (at night their light goes out, only the red flashing is left). All cars go down to the ground floor, riders get out there, everybody waiting takes the stairs (the concierge too). When it is over, everybody carries on from wherever they ended up. Usually a drill; sometimes somebody at a house-warming has burnt the snacks. No penalty, and 20 coins for keeping calm.",
        where: "From stage 4 (up to floor 7)",
        chance: "Rare: a few times a game at most, never twice within 8 minutes.",
        hint: "Everybody out!"
    },
    {
        id: "moving",
        cat: "events",
        name: "Moving day",
        text: "Somebody is moving out: three carts of furniture on one upper floor, all bound for the lobby. Each takes three of the four places, so each needs a car to itself. The apartment will not stay empty for long.",
        where: "By day, from stage 2 (up to floor 5)",
        chance: "A planned event: one every 2-3 minutes from stage 2 (up to floor 5), each at its own time of day. Every kind comes once before any comes again.",
        hint: "Everything must go."
    },
    {
        id: "tenants",
        cat: "events",
        name: "New tenants",
        text: "New tenants move in: two carts of furniture wait in the lobby, bound for the apartment that was left empty on moving day (or for one of the newest floors). Each takes three of the four places. Their house-warming is next.",
        where: "By day, from stage 2 (up to floor 5)",
        chance: "A planned event: one every 2-3 minutes from stage 2 (up to floor 5), each at its own time of day. Every kind comes once before any comes again.",
        hint: "Everything must come in."
    },
    {
        id: "party",
        cat: "people",
        name: "The party guests",
        text: "New tenants celebrate: six people in party hats and bow ties, all going to the same floor. They arrive as one crowd and, later, leave as one. Send a car. Or two. And keep an eye on the snacks. After midnight some of the people coming home from the street still wear a party hat: they are back from a party somewhere in town.",
        where: "In the evening, from stage 2 (up to floor 5)",
        chance: "A planned event: one every 2-3 minutes from stage 2 (up to floor 5), each at its own time of day. Every kind comes once before any comes again.",
        hint: "Bring a bottle."
    },
    {
        id: "delegation",
        cat: "people",
        name: "The investors",
        text: "The owner shows the tower to investors: three VIPs in the lobby at once, three suits that arrive together, ride to one floor together and leave together, three short tempers.",
        where: "Late in the morning, from stage 2 (up to floor 5)",
        chance: "A planned event: one every 2-3 minutes from stage 2 (up to floor 5), each at its own time of day. Every kind comes once before any comes again.",
        hint: "The owner has guests."
    },
    {
        id: "heat",
        cat: "events",
        name: "Heat wave",
        text: "For 90 seconds everybody who arrives has only 80% of their usual patience. Those already waiting keep theirs.",
        where: "Around midday, from stage 2 (up to floor 5)",
        chance: "A planned event: one every 2-3 minutes from stage 2 (up to floor 5), each at its own time of day. Every kind comes once before any comes again.",
        hint: "Somebody open a window."
    },
    {
        id: "window",
        cat: "behaviours",
        name: "The resident at the window",
        text: "An ordinary guest of the line steps out, walks to a sash window, slides up the lower pane and looks at the sky for a moment, then goes back to his place in the queue (his patience goes on running meanwhile). For a minute or two the sky looks in with no glass between. The windows are not all alike: seven subtle looks (a dark, walnut, white, slate, olive or cream frame, more or fewer glazing bars, a tint of the glass, a sill), dealt so that neighbors differ. Then a stranger in a black bowler hat comes along and shuts it. Nobody knows who he is.",
        where: "A lobby with a window where one or two people wait",
        chance: "A little surprise: frequent in the first minutes of a run, rarer later (one every few minutes). Unlike the other little scenes it does not need an empty lobby: it needs one guest in line to open the window.",
        hint: "Who closes it?"
    },
    {
        id: "painter",
        cat: "people",
        name: "The painter",
        text: "A painter in white overalls and a paper hat climbs the stairs with a bucket and paints every railing, from the ground floor to the top, leaving a WET PAINT sign behind. Then he takes the elevator down like anybody else. He whistles the whole time he is in the building (the whole tune from start to end, a short pause, the tune again), and stops when the fire alarm sounds. The railings keep the color for the rest of the run, and floors built later get it too. If he comes again, he paints over it in a new color: red first, then cream, green, yellow, blue.",
        where: "The stairs, all the way up; after the evening rush, 18:00-21:00",
        chance: "A very rare surprise: once in a long while.",
        hint: "The railings will never be the same."
    },
    {
        id: "quarrel",
        cat: "behaviours",
        name: "The quarrelling neighbors",
        text: "Two neighbors who come in together, already at odds, marked by a crimson top hat and a navy knit hat. In line the words fly, one at a time, then both at once. Then they make up and go back to waiting. Just for the eyes.",
        where: "Any line, 9:00-1:00",
        chance: "A little surprise: frequent in the first minutes of a run, rarer later (one every few minutes).",
        hint: "Words are exchanged."
    },
    {
        id: "joke",
        cat: "behaviours",
        name: "The joker",
        text: "Two ordinary guests side by side in line: one tells a joke, the other answers (\"Who's there?\" in the knock-knock ones), and at the end both burst out laughing 🤣. One of a hundred short jokes. Then they go back to waiting. Just for the eyes.",
        where: "Any line, from 8:00 into the small hours",
        chance: "A little surprise: frequent in the first minutes of a run, rarer later (one every few minutes).",
        hint: "Did you hear the one about..."
    },
    {
        id: "chat",
        cat: "behaviours",
        name: "The chatty neighbors",
        text: "Two ordinary guests side by side in line, neighbors for the moment: \"Hello, neighbor!\", a compliment, a word about the weather, a few short lines said in turns. One of twenty little talks. No laughing and no shouting, then they go back to waiting. Just for the eyes.",
        where: "Any line, 8:00-23:00",
        chance: "A little surprise: frequent in the first minutes of a run, rarer later (one every few minutes).",
        hint: "Good to see you!"
    },
    {
        id: "shopper",
        cat: "people",
        name: "The shopper",
        text: "Just in from the street with a straw hat and two bags of shopping held in front, one on each side: the shopping is going home. Dressed in the color of the floor they are going to, like any guest.",
        where: "The ground floor, while the shops are open (9:00-21:00)",
        chance: "A little surprise: frequent in the first minutes of a run, rarer later (one every few minutes).",
        hint: "Two bags, one straw hat."
    },
    {
        id: "courier",
        cat: "people",
        name: "The courier",
        text: "A brown uniform, a yellow cap and a parcel held to the chest. Somebody upstairs is waiting for it.",
        where: "The ground floor, 8:00-21:00",
        chance: "A little surprise: frequent in the first minutes of a run, rarer later (one every few minutes).",
        hint: "Somebody upstairs is waiting for it."
    },
    {
        id: "dogwalker",
        cat: "people",
        name: "The dog walker",
        text: "A fisherman's hat, an olive coat and a small dog on a red leash: out for a walk in the morning, home again later. The dog barks, and whoever stands right next to it loses patience about 40% faster. Click the owner to calm the dog for half a minute. The click is for the dog only: the owner gets no kind word from it.",
        where: "Down to the lobby in the morning, up from it later in the day (6:00-22:00)",
        chance: "A rare surprise: a few times in a long run.",
        hint: "Woof."
    },
    {
        id: "gas",
        cat: "behaviours",
        name: "The smelly guest",
        text: "An ordinary guest who lets one go just as they step out of the elevator: for a moment they stand there with a red face 😳 and a green cloud behind them, and the smell stays in the car for about nine seconds. Whoever gets in meanwhile (or is still riding) pulls a sick face 🤢 and grumbles about it (“Ew, what is that smell?!”, “Open a window!”). You will see who is about to board.",
        where: "Any floor, any time",
        chance: "A rare little surprise: a few times in a long run.",
        hint: "Open a window."
    },
    {
        id: "sniffle",
        cat: "behaviours",
        name: "The sniffler",
        text: "An ordinary guest with a cold who sneezes every six seconds or so 🤧. Everybody in the same line or car answers with an indignant face and a ❗, and they are left red in the face 😳 for a moment. Just for the eyes.",
        where: "Any floor, any time",
        chance: "A rare little surprise: a few times in a long run.",
        hint: "Bless you."
    },
    {
        id: "headphones",
        cat: "behaviours",
        name: "The music lover",
        text: "An ordinary guest in big headphones, with notes drifting round the head: they brought a soundtrack for the wait. The music makes the time pass, so they have half as much patience again as anybody else. And they do not mind the wait: they nod along in a good mood even when the bar runs low, and only rarely look annoyed. A real reason, like a power cut, still makes them scream.",
        where: "Any floor, any time",
        chance: "A little surprise: frequent in the first minutes of a run, rarer later (one every few minutes).",
        hint: "Can't hear you."
    },
    {
        id: "nightshift",
        cat: "people",
        name: "The night-shift worker",
        text: "A blue overall and a thermos: off to the night shift in the evening, home again at dawn with sleepy eyes.",
        where: "Down to the lobby between 20:00 and 23:00, up from it between 5:00 and 8:00",
        chance: "A little surprise: frequent in the first minutes of a run, rarer later (one every few minutes).",
        hint: "Works while you sleep."
    },
    {
        id: "mop",
        cat: "people",
        name: "The cleaner",
        text: "The cleaner, the caretaker of the building, comes in from the street with a mop and a bucket, takes the stairs up to three floors next to each other (any three, a new choice every visit) and mops only those, working his way up: both lobbies of each of the three, a pale blue wet patch (it comes in seven shapes: a pool, a streak, blobs, a trail of drops, slanted strokes...) and a yellow WET FLOOR sign left behind (they go together), then up the stairs to the next; on the floors below them he only climbs the stairs, he does not mop. He is one man the whole way: from the left lobby he walks across in front of the elevator doors to the right one, back across to the stairs, up the flight and on, never out of sight. After the third floor he joins the queue and rides the elevator down. He whistles the whole time he is in the building (the whole tune from start to end, a short pause, the tune again), on the stairs and on his ride down too, and stops when the fire alarm sounds. It takes a few minutes.",
        where: "Every floor, from the ground up; at dawn, before people leave for work (4:30-7:00)",
        chance: "A rare surprise: a few times in a long run.",
        hint: "Mind the wet floor."
    },
    {
        id: "plant",
        cat: "people",
        name: "The gardener",
        text: "Some lobbies have a potted plant from the start, in a random place (never in line by the shafts) and in seven kinds: a leafy bush, a tall ficus, a cactus, flowers, a snake plant, a small palm, a succulent. Now and then the gardener in a straw hat comes with his watering can and works his way up the building through the neighboring lobbies (up the stairs when the next plant is on another floor): at each plant he stands next to it, tilts the can, the water runs onto the plant and it perks up for a moment. He waters two to four of them, one man the whole way: across in front of the elevator doors and up the stairs, never out of sight.",
        where: "A lobby, at midday between the rushes (10:00-14:00)",
        chance: "A rare surprise: a few times in a long run.",
        hint: "The flowers get their drink."
    },
    {
        id: "phone",
        cat: "behaviours",
        name: "The guest on the phone",
        text: "Left alone long enough, an ordinary guest takes out their phone: held up to the face, head bowed, a little smile. Time flies when you scroll: their patience runs out more slowly.",
        where: "Any floor, somebody waiting alone",
        chance: "Everyday: about one in four ordinary guests, after 6 to 12 seconds alone. Sometimes also as a little surprise.",
        hint: "Time flies when you scroll."
    },
    {
        id: "charger",
        cat: "behaviours",
        name: "The guest with a dead battery",
        text: "An ordinary guest who was too long on the phone: the battery is dead. They walk to the wall outlet at the end of the lobby (every floor has its own look: cream, white, dark, metal, round, double or raised) and stand there, plugged in: not waiting for the elevator, patience standing still. Then back to the doors, no calmer than before.",
        where: "A lobby; somebody waiting alone after a while on the phone (from 14:00 into the night)",
        chance: "A rare surprise: a few times in a long run.",
        hint: "1% left."
    },
    {
        id: "power",
        cat: "events",
        name: "Power cut",
        text: "Darkness until you act. It always strikes while a car is moving with riders inside. The breaker slams, every lamp in the building goes out (by day the sun still shines through the windows, so it only dims; at night the building goes dark) and every car stops where it is. The riders shut inside scream and panic, and the people waiting keep losing patience. Whoever is in a car with its doors still open runs for the stairs; people on wheels stay inside. The power does not come back by itself: click the fuse box on the ground floor, high on the wall by the stairs (it pulses and says so). Then the drives wind up, the tubes flicker, the breaker slams back in and a bell rings, and only when the bell has died away does everything pick up where it left off. A day that ends in the dark has its breaker reset at night.",
        where: "By day, from stage 4 (up to floor 7)",
        chance: "Very rare: a planned event, once or twice a game, never twice within 15 minutes.",
        hint: "Darkness until somebody finds the fuse box."
    },
    {
        id: "railing",
        cat: "behaviours",
        name: "The railing jumper",
        text: "An ordinary guest on the first floor has had enough and will not take the stairs: over the railing, a hard landing in the lobby, a dizzy walk out of the door. It counts as giving up. Now and then somebody does it just for fun, and that costs you nothing. Never a VIP, never somebody on wheels.",
        where: "The first floor",
        chance: "About one in five of those who give up on the first floor; the ones who jump for fun are a rare surprise.",
        hint: "A shortcut nobody recommends."
    },
    {
        id: "bowler",
        cat: "people",
        name: "The man in the bowler hat",
        text: "A stranger in a black bowler hat and a dark suit. He shuts the windows other people open, comes with a ladder when a lobby lamp dies at night, and says nothing. Who is he?",
        where: "Anywhere, in office hours (9:00-17:00). Look closely. Late in the evening, when a lobby lamp sputters and goes out, he comes to change it (21:00-24:00).",
        chance: "Rare, and never the same way twice: at a window, in the elevator, or under a dead lamp (that one is a little surprise, frequent in the first minutes of a run, rarer later). Three sightings tell his story.",
        hint: "Somebody is keeping notes. Somebody has a ladder.",
        stages: [
            { text: "A stranger in a black bowler hat and a dark suit. He shuts the windows other people open, comes with a ladder when a lobby lamp dies at night, and says nothing. Who is he?" },
            { text: "Him again. He rides the elevator without a word, writing in a little notebook. What is he counting?" },
            { name: "The inspector", text: "Now you know: the building inspector. Every new floor, every open window, every slow elevator goes into the notebook. He shuts the windows. And when a lobby lamp sputters at night, flares up and dies in one white flash, the glass cracked, he is the one who comes after a long dark wait with a ladder, changes the bulb without a word and goes. He has been here from the start." }
        ]
    },
    {
        id: "overrun",
        cat: "events",
        name: "The overrun lobby",
        text: "When too many people stand in one lobby for too long (Easy 14 people for a minute, Normal 12 for 40 seconds, Hard 11 for 35), the building is closed and the day is lost: you play it again from the night before. A warning comes at 20, 10 and 5 seconds to the end, and the count starts again as soon as the lobby clears. Whoever does nothing meets it within minutes. Send cars there, cheer people up, dispatch.",
        where: "In a lobby that is full for too long",
        chance: "Only when the lobby is not served.",
        hint: "A lobby that is too full."
    },
    {
        id: "gaveup",
        cat: "events",
        name: "Taking the stairs",
        text: "Somebody runs out of patience and walks. It costs satisfaction, more when they leave furious and the climb is long. Coffee, kind words, indicators and faster elevators keep them waiting.",
        where: "When people wait too long",
        chance: "Whenever somebody's patience runs out.",
        hint: "Stairs, then."
    },
    {
        id: "complaint",
        cat: "events",
        name: "Complaint",
        text: "Somebody who cannot take the stairs has waited far too long and files a complaint. It costs more satisfaction than a walk-out.",
        where: "Wheelchairs, strollers and carts",
        chance: "Whenever such a guest runs out of patience (once per guest).",
        hint: "Somebody who could not walk away."
    },
    // ---- the new scenes (SCENES_PLAN.md) --------------------------------------
    {
        id: "pizza",
        cat: "people",
        name: "The pizza delivery",
        text: "A red cap and a red jacket, one to three flat boxes held level in front of him (now and then a can of a drink on top) and a wisp of steam. He rides up from the street, leaves the pizza in a flat and comes back down without it. Whoever waits next to him sniffs the air: \"Mmm, pizza!\" Lift him by the scruff and the boxes stay level. Just for the eyes: no tip, no cost.",
        where: "Up from the street, in the evening and at night (18:00-1:00)",
        chance: "A little surprise, one of the common ones.",
        hint: "Still hot."
    },
    {
        id: "hands",
        cat: "behaviours",
        name: "Holding hands",
        text: "Two people of one party come in hand in hand, with one heart over the two of them. They never part: they get into a car only together (when just one place is left they let the people behind go first), get out one right after the other and walk off the same way. When one has had enough, both take the stairs. Lift one of them and the other one reaches after; carry one to another floor and the hands let go.",
        where: "Any line, 8:00-23:00",
        chance: "A little surprise: one every few minutes.",
        hint: "Two of a kind."
    },
    {
        id: "sleeper",
        cat: "people",
        name: "The sleepwalker",
        text: "Bright pajamas, all of one cloth with the nightcap (three colors, stripes, dots or checks), the arms held out level the way he walks, the eyes shut and a 💤 over the head. In the middle of the night he comes out of his flat and rides to a floor where he does not live. There he steps out of the car, stands by the doors swaying for a while, then calls the car again and rides home. He never loses patience and does not count for the score. The line whispers: \"Shh, don't wake him!\" A click wakes him up (😳 \"Where... am I?\") and he goes straight home. Lift him and he wakes with a fright 😱.",
        where: "The upper floors, late at night (23:00-1:00)",
        chance: "A rare surprise.",
        hint: "Never wake a sleepwalker."
    },
    ...(CYCLIST_ON
        ? [
              {
                  id: "cyclist",
                  cat: "people" as CatId,
                  name: "The cyclist",
                  text: "A helmet, a high-visibility vest and a bike walked right at his side, the handlebar always the way he goes (five colors of bike, four helmets). In the car the bike is turned to face the doors and takes a second place next to him. When the wait runs out he carries the bike up the stairs on his shoulder. A click cheers him like anybody (twice at most), and he says thank you with his bell. Lift him and the bike stays where it stands.",
                  where: "Down to the street in the morning (6:00-9:00), up from it in the late afternoon (16:00-19:00)",
                  chance: "A little surprise.",
                  hint: "Ding ding!"
              }
          ]
        : []),
    {
        id: "leak",
        cat: "people",
        name: "The plumber",
        text: "A pipe bursts in a flat: it drips from the ceiling at the far end of the lobby below, a brown stain spreads over the ceiling and a puddle grows on the floor. A little later the plumber, in blue bib overalls over a red shirt, with a red wrench and a toolbox, walks in from the street and takes the stairs up to it, puts a bucket under the drops, takes the stairs to the flat above and fixes the pipe. Then he comes back down, picks up his bucket and rides down. The stain stays on the ceiling for the rest of the run (seven shapes). He is a worker of the building (one at a time) and does not count for the score.",
        where: "Any floor but the top one. A burst pipe keeps no hours (only the small hours are spared: the job must be done before the night closes the day).",
        chance: "A rare surprise.",
        hint: "Drip, drip, drip."
    },
    {
        id: "drill",
        cat: "events",
        name: "The neighbor with a drill",
        text: "Somebody behind the wall of a lobby (in the middle of the bare wall, between the windows) is putting up a shelf: the wall shakes, dust falls, once the tip of the drill pokes through (the hole stays for the rest of the run), and words come through the wall. Two to four bursts in fifteen seconds. Only the line of that one lobby hears it: they cover their ears (\"Again?!\") and lose about 15% of their patience over the fifteen seconds. Nothing stops him: he drills until the job is done.",
        where: "A lobby with a line, 10:00-19:00",
        chance: "A rare surprise.",
        hint: "Bzzzzz!"
    },
    {
        id: "cat",
        cat: "events",
        name: "The lost cat",
        text: "The regular of the building sometimes carries her cat in her arms. Every tower has its own cat: a ginger tabby, a black one, a gray one or a calico. Is there a story behind it?",
        where: "By day (8:00-19:00), the episodes in their order; they go round and round",
        chance: "A rare surprise: the next episode each time. The lady and her cat can be met at any time, even before the story begins. One cat on the screen at a time.",
        hint: "Meow?",
        stages: [
            { name: "The lost cat 1/3: the escape", text: "A cat dashes through a lobby, past the line and up the stairs. Everybody turns: \"A cat!\" Whose is it? (Click it: it meows.)" },
            { name: "The lost cat 2/3: the search", text: "The regular of the building walks into her lobby calling \"Kitty, kitty...\" and pins a LOST CAT note on the wall. The note stays until the cat is back." },
            { name: "The lost cat 3/3: home at last", text: "A neighbor comes in from the street with the cat at his feet and rides with it to the lady's floor. The note comes down, a heart goes up, and the people waiting there are touched: they forgive a part of their wait (about 30%). Some day the cat will run off again. A click on the cat: a meow and a heart; it does not let itself be lifted." }
        ]
    },
    // ---- Christmas (December only) ----------------------------------------
    {
        id: "santa",
        cat: "xmas",
        name: "Santa Claus",
        text: "A red coat, a red cap with a white pompom, a white beard, a black belt and a sack on his back. He takes two places in a car, like a wheelchair. When the wait runs out he does not storm off: he smiles, says 'It is nothing, I will take the stairs' and walks, and it costs the bar nothing. He says only Santa's words (Ho ho ho! Merry Christmas! Have you been good?). Teasing does not move him: a poke or a click only makes him laugh or say something kind, and only the waiting wears his patience down. He does nothing that Santa would not do: no arguing or cursing, no jokes, no smells, no sneezing, no phone, no headphones, no coffee, no jumping over the railing, no sprinting for doors, no squeezing into a full car, no anger. He is a plain visit: no bonus, no penalty.",
        where: "December only (by the clock of your device), if the Christmas decorations are on",
        chance: "Once a day, by day, at a random moment, never in the first 90 seconds.",
        hint: "Ho ho ho! Only in December."
    }
];
