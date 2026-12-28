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

/** the planned events of a run (runplan.ts) share one deck: 130-180 s between two of them, each at its own hours */
const PLANNED = "One big event every 2-3 minutes of the day; they take turns.";
const COMMON = "Common.";
const RARE = "Rare: a few times in a long game.";

export const CATALOG: Entry[] = [
    // ---- people ----------------------------------------------------------
    {
        id: "guest",
        cat: "people",
        name: "Resident",
        text: "Presses the button and waits. The color is the floor they want, the bar is their patience, the pink number is how many kind words they still take.",
        where: "Everywhere",
        chance: "Always.",
        hint: "You meet them first."
    },
    {
        id: "vip",
        cat: "people",
        name: "VIP",
        text: "Red tie, tiny patience. Waiting and riding under 40 seconds: a fat tip (about 28 coins). Over 75: trouble with the owner.",
        where: "From stage 2 (up to floor 5), 7:00-22:00",
        chance: "About one a minute, later one every 35 seconds.",
        hint: "Wears a tie and is late for something."
    },
    {
        id: "late",
        cat: "people",
        name: "Latecomer",
        text: "Wait for meee! Sprints for a car that is about to leave. Some make it, some get the doors right in front of the nose.",
        where: "Wherever a car opens its doors",
        chance: "One time in three, after the first 90 seconds.",
        hint: "Hold the door!"
    },
    {
        id: "wheelchair",
        cat: "people",
        name: "Wheelchair user",
        text: "Takes 2 of the 4 places and rolls in slowly. No stairs on wheels: out of patience, they stay and complain.",
        where: "From 1:30 of play, 7:00-22:00",
        chance: "Somebody on wheels comes every 20 seconds, half as often in a rush.",
        hint: "Rolls in, never takes the stairs."
    },
    {
        id: "stroller",
        cat: "people",
        name: "Parent with a stroller",
        text: "Baby on board! Takes 2 places and rolls straight to the front of the line. The line is not amused.",
        where: "From 1:30 of play, 7:00-20:00",
        chance: "About every 40 seconds, rarer once the carts join in.",
        hint: "Excuse me, coming through!"
    },
    {
        id: "cart",
        cat: "people",
        name: "Mover with a cart",
        text: "Somebody's living room on wheels. Takes 3 of the 4 places, slowly, and never the stairs.",
        where: "From stage 3 (up to floor 6), 8:00-18:00",
        chance: "About one a minute.",
        hint: "A sofa that wants to go upstairs."
    },
    {
        id: "kid",
        cat: "people",
        name: "Naughty kid",
        text: "So many buttons! Presses four of them, and the car must visit them all. Sometimes the balloon slips away: click it in the sky. Pop!",
        where: "From stage 3 (up to floor 6), 7:00-21:00",
        chance: "About one every 70 seconds.",
        hint: "Small, quick, and fond of buttons."
    },
    {
        id: "tech",
        cat: "people",
        name: "Engineer",
        text: "The elevator doctor. Repairs the broken car, then rides it straight down to the ground floor. A visit costs 10 coins, or nothing with a maintenance contract.",
        where: "At a broken car, once he is called",
        chance: "Always.",
        hint: "Hard hat, toolbox, no hurry."
    },

    {
        id: "elder",
        cat: "people",
        name: "Elderly guest",
        text: "Your favorite neighbor, off to the shops and back. Slow to step in, but waits half as long again as the others.",
        where: "From stage 1 or 2 (up to floor 4 or 5), 7:00-19:00",
        chance: "About every 55 seconds, in turns with the real estate agent.",
        hint: "Never in a hurry."
    },
    {
        id: "tour",
        cat: "people",
        name: "The real estate agent",
        text: "\"And here we have... an elevator!\" An agent and three buyers, all to one floor. They fill a whole car.",
        where: "From stage 2, 3 or 4 (up to floor 5, 6 or 7), 9:00-19:00",
        chance: "About every 55 seconds, in turns with the elderly guest.",
        hint: "Four people, one set of keys."
    },

    // ---- actions ---------------------------------------------------------
    {
        id: "priority",
        cat: "actions",
        name: "Send a car",
        text: "Right-click a floor and the quickest car rushes there. If it has riders, it drops them off first. Then it needs 12 seconds of rest.",
        where: "Right-click a floor"
    },
    {
        id: "cheer",
        cat: "actions",
        name: "Cheer somebody up",
        text: "Click somebody who waits: a kind word gives back some patience. It works twice, then they get cross.",
        where: "Click a person"
    },
    {
        id: "lift",
        cat: "actions",
        name: "Pick somebody up",
        text: "Up they go! No elevator takes somebody who dangles in the air, and once down they are dizzy.",
        where: "Press and drag a person"
    },
    {
        id: "callengineer",
        cat: "actions",
        name: "Call the engineer",
        text: "Click the car with the yellow sign: his phone rings (a green card with a handset over the car), and the engineer is on his way. The sign shows how it is going.",
        where: "Click a broken car",
        hint: "Something to do once something breaks.",
        needs: "breakdown"
    },
    {
        id: "fusebox",
        cat: "actions",
        name: "Reset the fuse box",
        text: "Who turned off the lights? Click the pulsing gray box on the wall and everything moves again.",
        where: "The ground floor, by the stairs",
        hint: "Something to do once the lights go out.",
        needs: "power"
    },
    {
        id: "expressstop",
        cat: "actions",
        name: "Switch an express stop",
        text: "Click the doors of the express car to add or drop a stop. Red lamp: it stops. Stripes: it whooshes past. The bar shows how many people want that stop.",
        where: "Click the doors of an express car",
        hint: "Some doors open only where you say.",
        needs: "express"
    },
    {
        id: "calmdog",
        cat: "actions",
        name: "Calm the dog",
        text: "Shhh! Click the dog walker and the dog is quiet for half a minute. Good boy!",
        where: "Click the dog walker",
        hint: "Who is a good boy?",
        needs: "dogwalker"
    },
    // ---- upgrades (the prices come from the shop) ---------------------
    {
        id: "car",
        cat: "upgrades",
        name: "Extra car",
        text: "One more car, a lot less waiting. Each car eats 17 coins of electricity a day, more in a taller tower.",
        where: "Shop",
        hint: "Two are better than one."
    },
    {
        id: "doors",
        cat: "upgrades",
        name: "Faster door operators",
        text: "Hop in, hop out: 20% faster with every level. And the doors get a shiny trim.",
        where: "Shop",
        hint: "Hop in, hop out."
    },
    {
        id: "coffee",
        cat: "upgrades",
        name: "Lobby seating & coffee",
        text: "Grumpy people have a coffee and calm down. Every level puts it on more floors, and everybody waits 15% longer.",
        where: "Shop",
        hint: "A cup of patience."
    },
    {
        id: "music",
        cat: "upgrades",
        name: "Elevator music",
        text: "La la laaa. With every level, missed cars and teasing bother people 25% less.",
        where: "Shop",
        hint: "La la laaa."
    },
    {
        id: "sensor",
        cat: "upgrades",
        name: "Polite riders",
        text: "Riders hold the door for anybody still walking up to the car. How nice!",
        where: "Shop",
        hint: "The magic word is please."
    },
    {
        id: "indicator",
        cat: "upgrades",
        name: "Hall indicators",
        text: "Is it coming now? Arrows, then floor numbers, then seconds over the doors. People who know wait more calmly.",
        where: "Shop",
        hint: "Where is it now? And now?"
    },
    {
        id: "maintenance",
        cat: "upgrades",
        name: "Maintenance contract",
        text: "The engineer moves into the lobby closet: he comes faster, for free, and cars break down less often. Level 2: faster repairs, too.",
        where: "Shop",
        hint: "Somebody lives in the closet."
    },
    {
        id: "parking",
        cat: "upgrades",
        name: "Group control",
        text: "Clever cars! They park where they will be needed: upstairs in the morning, in the lobby when people come home.",
        where: "Shop",
        hint: "Cars that think ahead."
    },
    {
        id: "speed",
        cat: "upgrades",
        name: "High-speed drives",
        text: "Zoom! Every level makes all cars a quarter faster. With all four they are twice as fast.",
        where: "Shop",
        hint: "Faster. Faster still!"
    },
    {
        id: "express",
        cat: "upgrades",
        name: "Express car",
        text: "Your last car stops only in the lobby and on the floors you choose: click its doors to change them. Level 2: 50% faster. Levels 3 and 4: the same with a second car.",
        where: "Shop; then the doors of the express car",
        hint: "Next stop: almost nowhere."
    },
    {
        id: "service",
        cat: "upgrades",
        name: "Service elevator",
        text: "A car with a yellow band for everything on wheels, so the other cars stay free. Ordinary people may ride too.",
        where: "Shop",
        hint: "Sofas this way, please."
    },
    {
        id: "vipkey",
        cat: "upgrades",
        name: "VIP service key",
        text: "VIPs are picked up first, and a VIP riding alone goes non-stop. Fancy!",
        where: "Shop",
        hint: "Suits go first."
    },

    {
        id: "engineer",
        cat: "upgrades",
        name: "Remote monitoring",
        text: "\"Hello? I do not feel well.\" A broken car calls the engineer by itself: you hear the phone ring and see the green card over it.",
        where: "Shop",
        hint: "A car with a phone."
    },
    {
        id: "dispatcher",
        cat: "upgrades",
        name: "Dispatcher",
        text: "Sharp eyes! Sends a car to somebody who is about to give up. It uses your own Send a car.",
        where: "Shop",
        hint: "Somebody else's finger on the button."
    },
    {
        id: "concierge",
        cat: "upgrades",
        name: "Concierge",
        text: "Climbs the stairs and cheers up two people at a stop, VIPs first. Level 2: almost twice as fast, four people, and a very elegant hat.",
        where: "Shop",
        hint: "A suit with a kind word."
    },
    {
        id: "picks",
        cat: "upgrades",
        name: "A strategy for every new floor",
        text: "A present with every new floor: choose one of three strategies and keep it for the rest of the game.",
        where: "The night screen, stages 1 to 6 (up to floor 4 ... up to floor 9)",
        hint: "A present with every new floor."
    },

    // ---- events ----------------------------------------------------------
    {
        id: "flow",
        cat: "events",
        name: "Rush hours",
        text: "6-9: off to work, everybody wants down. 15-18: home again, everybody wants up. The red clock says: hurry!",
        where: "Always: watch the clock",
        chance: "Every day. The mornings of stages 6 and 7 (up to floor 9 and 10) are quiet.",
        hint: "Tick, tock."
    },
    {
        id: "week",
        cat: "events",
        name: "Seven stages, seven heights",
        text: "Seven stages, each one floor taller, each one day long. Make it to the night: ★. With 50% satisfaction ★★, with 75% ★★★. Lost? Play the day again.",
        where: "Always: the top bar",
        chance: "Every game.",
        hint: "Floor by floor."
    },
    {
        id: "growth",
        cat: "events",
        name: "The tower grows",
        text: "Very quiet builders add a floor at night. A taller tower brings new trouble, and costs more: salaries and electricity +18% a floor, the shop +8%.",
        where: "The night of stages 1 to 6 (up to floor 4 ... up to floor 9)",
        chance: "Six times a game.",
        hint: "Up, and up."
    },
    {
        id: "overload",
        cat: "events",
        name: "Overload",
        text: "The car is full, and one more tries to squeeze in: \"I am very small!\" The red lamp says no, and the doors wait.",
        where: "Full cars",
        chance: "At most once per stop.",
        hint: "Room for one more?"
    },
    {
        id: "breakdown",
        cat: "events",
        name: "Breakdown",
        text: "Clunk. The car takes its riders where they are going, then it stops. Click it to call the engineer.",
        where: "From stage 2 (up to floor 5), with 2 or more cars",
        chance: "About every two and a half minutes, less often with a maintenance contract.",
        hint: "Clunk."
    },
    {
        id: "alarm",
        cat: "events",
        name: "Fire alarm",
        text: "Everybody out! There is no fire, only a drill or burnt party snacks. It costs nothing, and you get 20 coins for staying cool.",
        where: "From stage 4 (up to floor 7)",
        chance: "Rare: never twice within 8 minutes.",
        hint: "Everybody out!"
    },
    {
        id: "moving",
        cat: "events",
        name: "Moving day",
        text: "Goodbye, neighbor! Three carts of furniture go down to the lobby, and each needs a car to itself.",
        where: "By day, from stage 2 (up to floor 5)",
        chance: PLANNED,
        hint: "Everything must go."
    },
    {
        id: "tenants",
        cat: "events",
        name: "New tenants",
        text: "Hello, neighbor! Two carts of furniture go up from the lobby, and each needs a car to itself.",
        where: "By day, from stage 2 (up to floor 5)",
        chance: PLANNED,
        hint: "Everything must come in."
    },
    {
        id: "party",
        cat: "people",
        name: "The party guests",
        text: "Party time! Six guests in party hats, all to the same floor. Better send two cars.",
        where: "In the evening, from stage 2 (up to floor 5)",
        chance: PLANNED,
        hint: "Bring a present."
    },
    {
        id: "delegation",
        cat: "people",
        name: "The investors",
        text: "Look busy! The owner brings three VIPs at once, all to the same floor.",
        where: "In office hours, from stage 2 (up to floor 5)",
        chance: PLANNED,
        hint: "The owner has guests."
    },
    {
        id: "heat",
        cat: "events",
        name: "Heat wave",
        text: "Phew! For 90 seconds everybody who comes in has only 80% of the usual patience.",
        where: "Around midday, from stage 2 (up to floor 5)",
        chance: PLANNED,
        hint: "Ice cream, anybody?"
    },
    {
        id: "window",
        cat: "behaviours",
        name: "The resident at the window",
        text: "Such a nice day! Somebody opens the window and goes back to the line. Later a stranger in a bowler hat shuts it.",
        where: "A lobby with a window where one or two people wait",
        chance: COMMON,
        hint: "Who closes it?"
    },
    {
        id: "painter",
        cat: "people",
        name: "The painter",
        text: "Paints every railing from bottom to top, whistling. Next time he brings another color.",
        where: "The stairs, 18:00-21:00",
        chance: "Very rare.",
        hint: "Do not touch the railing!"
    },
    {
        id: "quarrel",
        cat: "behaviours",
        name: "The quarrelling neighbors",
        text: "\"You started it!\" \"No, you did!\" They argue, then they hug. The people next to them have had enough.",
        where: "Any line, 9:00-1:00",
        chance: COMMON,
        hint: "You started it! No, you did!"
    },
    {
        id: "joke",
        cat: "behaviours",
        name: "The joker",
        text: "Knock, knock! One tells a joke, both laugh 🤣. There are a hundred, and some are even good.",
        where: "Any line, 8:00-2:00",
        chance: COMMON,
        hint: "Knock, knock!"
    },
    {
        id: "chat",
        cat: "behaviours",
        name: "The chatty neighbors",
        text: "\"Hello, neighbor!\" A friendly little chat, and the wait feels shorter.",
        where: "Any line, 8:00-23:00",
        chance: COMMON,
        hint: "Hello, neighbor!"
    },
    {
        id: "shopper",
        cat: "people",
        name: "The shopper",
        text: "\"I only went out for milk!\" Comes home with two very full bags.",
        where: "The ground floor, 9:00-21:00",
        chance: COMMON,
        hint: "Only went out for milk."
    },
    {
        id: "courier",
        cat: "people",
        name: "The courier",
        text: "Special delivery! What is in the parcel? Nobody knows.",
        where: "The ground floor, 8:00-21:00",
        chance: COMMON,
        hint: "Is it for me?"
    },
    {
        id: "dogwalker",
        cat: "people",
        name: "The dog walker",
        text: "A small dog with a very big opinion. The barking makes the neighbors in line lose patience. Click the owner to calm the dog.",
        where: "Out in the morning, home later in the day (6:00-22:00)",
        chance: RARE,
        hint: "Woof."
    },
    {
        id: "gas",
        cat: "behaviours",
        name: "The smelly guest",
        text: "Oops! Lets one go on the way out 😳. The smell stays in the car for nine seconds 🤢.",
        where: "Any floor, any time",
        chance: RARE,
        hint: "It was not me!"
    },
    {
        id: "sniffle",
        cat: "behaviours",
        name: "The sniffler",
        text: "Ah... ah... CHOO! 🤧 Sneezes every six seconds or so, and everybody stares.",
        where: "Any floor, any time",
        chance: RARE,
        hint: "Bless you!"
    },
    {
        id: "headphones",
        cat: "behaviours",
        name: "The music lover",
        text: "Waiting? What waiting? Nods along to the music, with half as much patience again.",
        where: "Any floor, any time",
        chance: COMMON,
        hint: "Pardon? I can't hear you!"
    },
    {
        id: "nightshift",
        cat: "people",
        name: "The night-shift worker",
        text: "Goes to work when you go to bed. Never without a thermos.",
        where: "Out 20:00-23:00, home 5:00-8:00",
        chance: COMMON,
        hint: "Works while you sleep."
    },
    {
        id: "mop",
        cat: "people",
        name: "The cleaner",
        text: "Swish, swish! Mops three floors in a row, whistling. Mind the wet floor!",
        where: "Any three floors, 4:30-7:00",
        chance: RARE,
        hint: "Swish, swish."
    },
    {
        id: "plant",
        cat: "people",
        name: "The gardener",
        text: "Gives two to four thirsty plants a drink. The cactus says it is fine, thank you.",
        where: "Lobbies with a plant, 10:00-14:00",
        chance: RARE,
        hint: "Somebody is thirsty, and green."
    },
    {
        id: "phone",
        cat: "behaviours",
        name: "The guest on the phone",
        text: "Just one more cat video... While they scroll, patience runs out less than half as fast.",
        where: "Any floor, somebody waiting alone",
        chance: "One guest in four.",
        hint: "Just one more video."
    },
    {
        id: "charger",
        cat: "behaviours",
        name: "The guest with a dead battery",
        text: "Oh no, 0%! Runs to the socket and guards the cable. The patience stands still meanwhile.",
        where: "Any lobby, 14:00-2:00",
        chance: RARE,
        hint: "1% left!"
    },
    {
        id: "power",
        cat: "events",
        name: "Power cut",
        text: "Click! All the lights are out and the cars are stuck. Be the hero: click the fuse box on the ground floor, by the stairs.",
        where: "Any time of the day, from stage 4 (up to floor 7)",
        chance: "Very rare: once or twice a game.",
        hint: "Who turned off the lights?"
    },
    {
        id: "railing",
        cat: "behaviours",
        name: "The railing jumper",
        text: "Geronimo! Hops over the railing instead of waiting, and lands dizzy but fine. It counts as giving up, unless it was just for fun.",
        where: "The first floor",
        chance: "One in five of those who give up there.",
        hint: "Geronimo!"
    },
    {
        id: "bowler",
        cat: "people",
        name: "The man in the bowler hat",
        text: "Shuts windows, changes lamps, says nothing. Who is he?",
        where: "At an open window, in the elevator (9:00-17:00) or under a dead lamp (21:00-24:00)",
        chance: "Now and then. Spot him three times to learn his secret.",
        hint: "Somebody is keeping notes. Somebody has a ladder.",
        stages: [
            { text: "Shuts windows, changes lamps, says nothing. Who is he?" },
            { text: "Him again, writing in a tiny notebook. What is he counting? Buttons? Sneezes?" },
            { name: "The inspector", text: "Mystery solved: he is the building inspector! While he takes notes, unhappy guests cost you more. And when a lamp dies, he brings the ladder." }
        ]
    },
    {
        id: "overrun",
        cat: "events",
        name: "The overrun lobby",
        text: "So many people that nobody can find the button! Clear the lobby in time, or you play the day again. The limit: 14 people for 60 seconds on Easy, 12 for 40 on Normal, 11 for 35 on Hard.",
        where: "In a lobby that is full for too long",
        chance: "Only when you forget about a lobby.",
        hint: "Like sardines."
    },
    {
        id: "gaveup",
        cat: "events",
        name: "Taking the stairs",
        text: "Step, step, grumble. Somebody has had enough and walks. The angrier they are and the longer the climb, the more satisfaction it costs.",
        where: "When people wait too long",
        chance: "Every time somebody's patience runs out.",
        hint: "Step, step, grumble."
    },
    {
        id: "complaint",
        cat: "events",
        name: "Complaint",
        text: "\"I want to speak to the manager!\" That is you. Somebody on wheels has waited too long and cannot take the stairs.",
        where: "Wheelchairs, strollers and carts",
        chance: "Once per guest.",
        hint: "May I speak to the manager?"
    },
    // ---- the new scenes (SCENES_PLAN.md) --------------------------------------
    {
        id: "pizza",
        cat: "people",
        name: "The pizza delivery",
        text: "Mmm, pizza! The whole line sniffs the air. Pick him up and the boxes stay level: a true professional.",
        where: "Up from the street, 18:00-1:00",
        chance: COMMON,
        hint: "Extra cheese, please."
    },
    {
        id: "hands",
        cat: "behaviours",
        name: "Holding hands",
        text: "They do everything together: get in, get out, even take the stairs. Aww.",
        where: "Any line, 8:00-23:00",
        chance: COMMON,
        hint: "Better together."
    },
    {
        id: "sleeper",
        cat: "people",
        name: "The sleepwalker",
        text: "Rides to the wrong floor, sways a little and rides back to bed 💤. Shh! A click wakes him up.",
        where: "Upstairs, 23:00-1:00",
        chance: "Rare, but every night in Bedtime mode.",
        hint: "Shh, don't wake him!"
    },
    ...(CYCLIST_ON
        ? [
              {
                  id: "cyclist",
                  cat: "people" as CatId,
                  name: "The cyclist",
                  text: "The bike needs a place of its own. Cheer him up with a click and he rings his bell.",
                  where: "Out 6:00-9:00, home 16:00-19:00",
                  chance: COMMON,
                  hint: "Ding ding!"
              }
          ]
        : []),
    {
        id: "leak",
        cat: "people",
        name: "The plumber",
        text: "Drip, drip... A bucket here, a red wrench there, and the pipe is fixed. The stain stays.",
        where: "Between the ground floor and the top one, 4:30-22:00",
        chance: RARE,
        hint: "Drip, drip, drip."
    },
    {
        id: "drill",
        cat: "events",
        name: "The neighbor with a drill",
        text: "BZZZZZ! Somebody is putting up a shelf, and the line covers its ears. Nobody can stop him.",
        where: "A lobby with a line, 10:00-19:00",
        chance: RARE,
        hint: "Bzzzzz!"
    },
    {
        id: "cat",
        cat: "events",
        name: "The lost cat",
        text: "It looks very innocent in its owner's arms. Too innocent. What is it planning?",
        where: "By day (8:00-19:00), a story in three parts",
        chance: RARE,
        hint: "Meow?",
        stages: [
            { name: "The lost cat 1/3: the escape", text: "Zoom! A cat dashes past the line and up the stairs. Whose is it?" },
            { name: "The lost cat 2/3: the search", text: "\"Kitty, kitty...\" Its owner pins a LOST CAT note on the wall." },
            { name: "The lost cat 3/3: home at last", text: "Hooray! A neighbor brings the cat home, and everybody waiting there feels better. It is already planning the next escape." }
        ]
    },
    // ---- Christmas (December only) ----------------------------------------
    {
        id: "santa",
        cat: "xmas",
        name: "Santa Claus",
        text: "The chimney was busy. Needs two places for himself and his sack, and never gets cross. Out of patience? He smiles and takes the stairs.",
        where: "December only, if the Christmas decorations are on",
        chance: "Once a day.",
        hint: "Ho ho ho! Only in December."
    }
];

// THE EASTER EGGS: a tab of their own in the catalog, there only when the language of the player has one. Polish only, so their words are not translated.
export const EGG_TAB = "Easter Eggi";
export const EGG_ALL_OFF = "Wyłącz wszystkie easter eggi";
export const EGG_OFF = "Wyłącz tę scenkę";
export const EGG_SCENES: { id: "winda" | "wiertla"; title: string; cast: { id: string; cat: string; name: string }[] }[] = [
    {
        id: "winda",
        title: "Nic śmiesznego: winda",
        cast: [
            { id: "egg1", cat: "people", name: "Adaś" },
            { id: "egg2", cat: "people", name: "Sąsiad Adasia 1" }
        ]
    },
    {
        id: "wiertla",
        title: "Nic śmiesznego: wiertła",
        cast: [
            { id: "egg1", cat: "people", name: "Adaś" },
            { id: "egg3", cat: "people", name: "Sąsiad Adasia 2" }
        ]
    }
];
