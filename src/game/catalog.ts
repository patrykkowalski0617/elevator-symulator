// The catalog: everything the game can do, in categories. One simple rule: it lists only what the player has seen (an entry is written down the
// moment it is met in a run: see markSeen in useHeartbeat.ts). The total in "12/98" tells how much there is still to find.
export type CatId = "people" | "actions" | "upgrades" | "events" | "faces";

export const CATEGORIES: { id: CatId; name: string; icon: string }[] = [
    { id: "people", name: "People", icon: "🧍" },
    { id: "actions", name: "Your actions", icon: "🖐" },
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
}

export const CATALOG: Entry[] = [
    // ---- people ----------------------------------------------------------
    {
        id: "guest",
        cat: "people",
        name: "Guest",
        text:
            "Comes in, presses the button and waits. The body colour is the destination floor, the bar over the head is the patience left, and the pink number is how many kind words they will still accept (grey: too annoyed right now). Click a waiting guest for a kind word: more patience, number minus one. With no words left, or when they are annoyed, a click or a pick-up (press and drag, let go to drop) only makes them lose patience.",
        where: "Everywhere",
        chance: "Always: they are most of the crowd."
    },
    {
        id: "vip",
        cat: "people",
        name: "VIP",
        text:
            "Wears a crown and has little patience. Delivered within 40 seconds in total (waiting plus riding) pays 25 coins (more in the endless tower) and a lot of points. A trip over 75 seconds costs you satisfaction. He carries a briefcase.",
        where: "Some levels, every now and then",
        chance: "Levels 3 to 7: on average one every 35, 50, 30, 25 and 40 seconds. None on levels 1 and 2."
    },
    {
        id: "late",
        cat: "people",
        name: "Latecomer",
        text:
            "Sprints for a car that is about to leave. Buy Polite riders, or the doors close in their face and they are annoyed. He runs with a briefcase and a puff of speed.",
        where: "Whenever a car opens",
        chance: "28% every time a car opens its doors (not in the first 6 seconds). With a busy car you will see several a minute."
    },
    {
        id: "wheelchair",
        cat: "people",
        name: "Wheelchair user",
        text:
            "Takes 2 of the 4 places in a car and boards slowly. Cannot take the stairs: when the wait is too long they stay and file a complaint.",
        where: "From level 2",
        chance: "From level 2: on average one special guest every 38 seconds, each kind equally likely. Level 2 has two kinds, so about one wheelchair per 76 seconds."
    },
    {
        id: "stroller",
        cat: "people",
        name: "Parent with a pram",
        text:
            "Takes 2 places and pushes to the front of the queue. Whoever was there first is not amused and gets annoyed.",
        where: "From level 2",
        chance: "From level 2: the same draw as the wheelchair, about one pram per 76 seconds on level 2 and per 115 seconds from level 3."
    },
    {
        id: "cart",
        cat: "people",
        name: "Courier with a trolley",
        text:
            "Takes 3 of the 4 places and boards slowly. Cannot take the stairs. Think twice before sending them with a crowd.",
        where: "From level 3",
        chance: "From level 3 only: about one courier per 115 seconds."
    },
    {
        id: "kid",
        cat: "people",
        name: "Naughty kid",
        text:
            "Gets in and slams four buttons at random, whether or not they are already lit, on any floor, up or down. Each button flares up in the cabin panel (the dots in the top left corner of a cabin: one per floor, three to a row, the highest floors on top; a lit dot is a floor somebody has pressed). He gets off at his own floor; the car visits the pressed floors on the way and then the ones that are left. He has a lollipop and a balloon on a string.",
        where: "From level 3",
        chance: "From level 3: on average one every 70 seconds."
    },
    {
        id: "tech",
        cat: "people",
        name: "Engineer",
        text:
            "Comes when you call him to a broken lift, climbs the stairs to the floor where it stands and repairs it there. Then the repaired car is his: it answers nobody else, he boards first and rides non-stop straight to the ground floor. Only somebody who is going to the ground floor too may get in with him; whoever waits to go up has to wait for another car. He never gives up waiting and does not count for the score. Hard hat, toolbox and wrench.",
        where: "When a car breaks down",
        chance: "Appears after every breakdown, always."
    },

    {
        id: "elder",
        cat: "people",
        name: "Elderly guest",
        text:
            "Walks with a stick. Slow on the doorstep (boarding takes almost twice as long as for anybody else), but very patient: waits half as long again before giving up. Takes one place and can use the stairs. Flat cap, glasses and a stick.",
        where: "In the tower, from the first or the second six minutes (the seed of the run decides)",
        chance: "One new guest (elderly or a tour group) about every 55 seconds once the opening is over; when both kinds are in the building each is half of them."
    },
    {
        id: "tour",
        cat: "people",
        name: "Tour group",
        text:
            "Four people who arrive together and all go to the same floor: either from the lobby up, or from one floor down to the lobby. A full car, and a pile of impatient people if you send it the other way. The guide holds up a flag; everybody wears a rucksack and a camera.",
        where: "In the tower, from the second to the fourth six minutes (the seed of the run decides)",
        chance: "Shares the 55-second draw with the elderly guest: when both are in the building, half of the new guests are tour groups."
    },

    // ---- actions ---------------------------------------------------------
    {
        id: "priority",
        cat: "actions",
        name: "Send a car",
        text:
            "Right-click a floor: it always works while the skill is ready. The car that can be there first (an empty one at once, a loaded one after it has delivered its riders, taking nobody new) runs there without stopping for anything else, and a gold star shows where, until the car arrives. Only then does the skill start to recharge (12 seconds). Use it before a rush hour, or for somebody who is about to give up.",
        where: "Right-click a floor",
    },
    {
        id: "cheer",
        cat: "actions",
        name: "Cheer somebody up",
        text:
            "Click a waiting person: a kind word makes the patience bar grow. Everybody takes at most two, and the number next to the bar shows how many are left. Do not overdo it: too much and they scold and curse.",
        where: "Click a person",
    },
    {
        id: "lift",
        cat: "actions",
        name: "Pick somebody up",
        text:
            "Press and drag a person: they dangle in the air and the lift cannot take them. Put them down and they are dizzy. Nobody can be held for long.",
        where: "Press and drag a person",
    },
    // ---- upgrades (names and prices come from the shop) ----------------
    {
        id: "car",
        cat: "upgrades",
        name: "Extra car",
        text: "A new shaft with its own car. The strongest upgrade, and each car (the first one too) costs 4 coins a minute in electricity.",
        where: "Shop",
    },
    {
        id: "doors",
        cat: "upgrades",
        name: "Faster door operators",
        text:
            "People get in and out faster. The doors get a metal trim (silver, then bright, then gold) and slide quicker.",
        where: "Shop",
    },
    {
        id: "coffee",
        cat: "upgrades",
        name: "Lobby seating & coffee",
        text:
            "A coffee machine and a bench in the lobby: on the ground floor, then on every third floor, then on every floor. Whoever is nearly out of patience walks over, drinks a coffee (one at a time) and comes back calm.",
        where: "Shop",
    },
    {
        id: "music",
        cat: "upgrades",
        name: "Elevator music",
        text:
            "A speaker on the ceiling of every lobby with notes floating out. Missed cars and teasing bother people less.",
        where: "Shop",
    },
    {
        id: "sensor",
        cat: "upgrades",
        name: "Polite riders",
        text:
            "A plaque on the wall: please hold the door. Riders wait for people who are still walking up to the car.",
        where: "Shop",
    },
    {
        id: "indicator",
        cat: "upgrades",
        name: "Hall indicators",
        text:
            "Level 1: arrows over the doors show which way a car comes. Level 2: also the floor of the nearest car. Level 3: also the time until it arrives. People wait calmer once a car is coming.",
        where: "Shop",
    },
    {
        id: "maintenance",
        cat: "upgrades",
        name: "Maintenance contract",
        text:
            "A service closet in the lobby: the engineer is on site, so repairs start at once instead of after a call-out. Level 2: and he works faster.",
        where: "Shop",
    },
    {
        id: "parking",
        cat: "upgrades",
        name: "Group control",
        text:
            "Idle cars wait where the next calls will come from. 15:00-18:00 (everybody comes home) all of them wait in the lobby, 6:00-9:00 (everybody leaves) they wait higher up, otherwise they are spread over the building with the first one in the lobby. After a fire alarm they stay in the lobby until the crowd is back. A panel in the lobby shows a lamp per car: amber moving, green parked, red broken.",
        where: "Shop",
    },
    {
        id: "speed",
        cat: "upgrades",
        name: "High-speed drives",
        text:
            "Every car drives and brakes faster: each of the four levels adds a quarter to the top speed and to the acceleration (level 4: twice as fast). Short hops get quicker too, so a crowded building empties faster. Every car wears one blue chevron per level on its cabin, and a flash of light shows the upgrade. The express car keeps its own bonus on top.",
        where: "Shop",
    },
    {
        id: "express",
        cat: "upgrades",
        name: "Express car",
        text:
            "The last car is marked with a red EXPRESS label on its doors, on every floor, and stops only in the lobby and on the floors you pick; its doors on the skipped floors are hatched dark, a red lamp marks the floors it serves. Click the doors of the express car on any floor to switch that stop on or off. Above every one of its doors there is a bar: the demand, that is how many people have a trip to or from that floor that the express car could carry (amber from four up). A long bar over hatched doors means a floor worth adding, a long bar over a red lamp means what you would cut off by switching it off, and no bar means the stop is wasted. New express cars start with the upper half of the building. Only people whose trip starts and ends at its stops ride it, everybody else takes the other cars: it relieves a crowded upper zone but takes a car from the middle floors. Level 2: it also runs faster (its label turns orange with a glint running over it and reads »EXPRESS»). It is always one car, the last. Needs 2+ cars.",
        where: "Shop, the express car doors",
    },
    {
        id: "express2",
        cat: "upgrades",
        name: "Second express car",
        text:
            "Another car skips floors, with stops of its own: it starts with the lower half of the building (the first express car keeps the upper half), and you switch its stops by clicking its doors, just like on the first one. It has its own bar of demand over every door. The other cars keep serving every floor: it takes nothing away from them, it only adds a second fast lane. Level 2 makes it faster. Available once the first express car is at level 2 and the building has 3+ cars.",
        where: "Shop, once it appears on the shelf; its doors on every floor",
    },
    {
        id: "service",
        cat: "upgrades",
        name: "Service lift",
        text:
            "The last car that is not an express car becomes the service lift and wears a yellow SERVICE band. Wheelchairs, prams and trolleys with furniture ride only in it, so an ordinary car is never blocked by a trolley that takes three of its four places; when it has none of them to carry it takes ordinary guests like any other car. If the service lift breaks down, the other cars take over until it is repaired. Needs 3+ cars.",
        where: "Shop, once it appears on the shelf; the yellow band on top of the car",
    },
    {
        id: "vipkey",
        cat: "upgrades",
        name: "VIP service key",
        text:
            "A key plate in the lobby. A car carrying only a VIP wears a gold EXPRESS strip and runs non-stop, and waiting VIPs are served first.",
        where: "Shop",
    },

    {
        id: "engineer",
        cat: "upgrades",
        name: "Engineer on duty",
        text:
            "A broken car calls its engineer by itself, the moment it has delivered its riders: you do not have to click it. (The maintenance contract still makes him quicker.)",
        where: "Shop, once it appears on the shelf",
    },
    {
        id: "dispatcher",
        cat: "upgrades",
        name: "Dispatcher",
        text:
            "Whenever your own Send a car skill is ready and somebody is about to give up (less than 35% of the patience left), a car is sent there for you. It checks every two seconds and uses the same skill, so it will not send a second car while yours is still on its way.",
        where: "Shop, once it appears on the shelf",
    },
    {
        id: "concierge",
        cat: "upgrades",
        name: "Concierge",
        text:
            "A concierge in a suit picks the floor where the most guests need a kind word (the ones who wait longest count most), walks the stairs there, waves at two of them from a distance and gives each a kind word, then picks the next floor. With nobody to cheer he waits in the lobby. Level 2: almost twice as fast, and four guests at every stop. Uses up the cheers of a guest just like you do.",
        where: "Shop, once it appears on the shelf",
    },
    {
        id: "picks",
        cat: "upgrades",
        name: "A perk for every new floor",
        text:
            "When the building grows, the game stops and offers three perks drawn from seven: patient tenants (+12% patience), higher rent (+15% for every delivery), a forgiving building (15% less satisfaction lost), greased doors (10% faster doors), a direct line (send a car twice as often), soundproofing (20% less bother from missed cars and teasing), a gentle door sensor (held doors stay open 50% longer). You take one. Four times in a run, so four perks. Which three you see depends on the seed.",
        where: "At 6:00, 12:00, 18:00 and 24:00",
    },

    // ---- events ----------------------------------------------------------
    {
        id: "flow",
        cat: "events",
        name: "Rush hours",
        text:
            "A residential house with a clock on the wall of the top floor, and windows. A day on the clock lasts four minutes of play and then comes round again. 6:00-9:00: everybody leaves for work, the crowd is bigger and heads for the lobby. 15:00-18:00: everybody comes home, the crowd is bigger and heads up. In between it is calmer, and from 1:00 to 5:00 hardly anybody uses the lift: a quiet night to catch your breath (and to spend the money). In the rush hours the plate of the clock turns red, like the label of the express car. All windows show the same: blue-grey by day, grey at night. When the sun is down (before 6:20 and after 17:40) the hall lamps switch on (on or off, nothing in between) and the house dims slightly.",
        where: "Every level",
        chance: "Always. In the endless tower a day lasts four minutes and comes round again."
    },
    {
        id: "growth",
        cat: "events",
        name: "The tower grows",
        text:
            "In the tower the building grows by itself every six minutes: two more floors on top (5, 7, 9, 11, 13) and more people living in it. The crowd grows with it, and with the new floors come new guests: VIPs, people with prams and trolleys, kids, breakdowns and, in the tall tower, fire alarms. The first minute and a half is always the same and calm.",
        where: "The whole run",
        chance: "Every six minutes, for thirty minutes."
    },
    {
        id: "overload",
        cat: "events",
        name: "Overload",
        text:
            "When a car is full, a fifth person may try to squeeze in. A red lamp flashes in the cabin and the doors stay open for a couple of seconds.",
        where: "Full cars",
        chance: "When a car is full and somebody waits at the floor: each waiting person has a 50% chance to try, once."
    },
    {
        id: "breakdown",
        cat: "events",
        name: "Breakdown",
        text:
            "A car goes out of service without warning. It delivers its riders first, wearing a yellow LAST TRIP strip. Then it is your job: click the broken car to call the engineer. The sign tells what happens: click to call, engineer called, on the way, repair in progress. Without a contract he takes a while to arrive. Left alone, a car comes back by itself after a very long time.",
        where: "From level 3, with more than one car",
        chance: "From level 3, with 2 or more cars: on average once every 75 seconds (with a maintenance contract 110 or 150 seconds). Only one car at a time, and never within a minute of a repair."
    },
    {
        id: "alarm",
        cat: "events",
        name: "Fire alarm",
        text:
            "A fire drill starts without warning: red strobe lamps shine on every floor. All cars go to the ground floor, nobody comes in and everybody waiting leaves by the stairs. Riders get out on the ground floor too. When it is over, whoever is still on the stairs goes to the lift on the floor they have reached, and whoever got out comes back to the lobby: everybody goes on to the floor they were heading for. No penalty, and 20 coins for handling it.",
        where: "From level 5",
        chance: "From level 5: about a 35% to 45% chance that it happens once in a level (never in the first minute). On the endless level it is rare: about once in 11 minutes, never twice within 8."
    },
    {
        id: "moving",
        cat: "events",
        name: "Moving day",
        text:
            "Three trolleys with furniture wait on the same upper floor, all going down to the lobby. Each takes three of the four places, so every one of them needs a car of its own.",
        where: "A planned event of the run",
        chance: "One event about every 130 to 180 seconds, from 3:20 on; each kind comes once in a drawn order before any comes again."
    },
    {
        id: "party",
        cat: "events",
        name: "Office party",
        text: "Six people in party hats and bow ties wait in the lobby, all going up to the same floor. They come as one crowd, from the same side, and when they go home they all leave towards the same side. Send a car, or two.",
        where: "A planned event of the run",
        chance: "One event about every 130 to 180 seconds, from 3:20 on; each kind comes once in a drawn order before any comes again."
    },
    {
        id: "delegation",
        cat: "events",
        name: "VIP delegation",
        text: "Three VIPs arrive in the lobby at once, each with a different floor to go to. Three crowns, three short tempers.",
        where: "A planned event of the run, from the second six minutes",
        chance: "One event about every 130 to 180 seconds; the delegation takes part in the draw from 6:00 on."
    },
    {
        id: "heat",
        cat: "events",
        name: "Heat wave",
        text: "For 90 seconds the people who arrive have only 80% of their usual patience. Those who were already waiting are not affected.",
        where: "A planned event of the run",
        chance: "One event about every 130 to 180 seconds, from 3:20 on; each kind comes once in a drawn order before any comes again."
    },
    {
        id: "ambient",
        cat: "events",
        name: "Life in the sky",
        text:
            "Now and then something crosses the sky behind the tower: a bird, a flock, a plane, a balloon drifting up. At night bats fly, and very rarely something stranger. It changes nothing in the game: it is there so that the quiet minutes are never empty.",
        where: "Around the tower, any time while you play",
        chance: "Part of the little surprises: see that entry. At night the strange one is rare."
    },
    {
        id: "curiosities",
        cat: "events",
        name: "Surprises",
        text:
            "Small harmless things that make the building feel alive: a bird, a plane, a balloon, a bat at night, a lamp that burns out, an open window, the red railing, a quarrel, shopping, somebody on the phone, somebody jumping over the railing. The first one happens the moment the game starts. Each of them is shown for the first time in the first minutes of a run, when there is nothing to fix yet: about one every minute. After that they only come back when you have already seen them, and only when things are quiet. Later they thin out to one every two minutes, then every few minutes, so that they stay a surprise. None starts while you are deciding what to buy: for a few seconds after something new appears in the shop, after you can first afford an upgrade, and after a purchase. They come in three tiers: the everyday ones (a bird, the phone, the window, shopping, the courier, a quarrel, the lamp, the night shift), the rare ones (a flock, a plane, a balloon, the cleaner, the plant, the dog walker, the railing jumper, the fire alarm) and the very rare ones (somebody painting the stairs, a flying saucer, the power cut). In the test lab the rare ones are marked ★ and the very rare ones ★★. They never come while you are busy, and the same one never comes twice in a row.",
        where: "Anywhere, mostly at the beginning of a run",
        chance: "From the first second on. Every 30 to 70 seconds in the first four minutes, about every 1.5 to 3 minutes at ten minutes."
    },
    {
        id: "bulb",
        cat: "events",
        name: "The lamp that burns out",
        text:
            "At night a lamp in one of the lobbies starts to sputter: it stutters, flares up brighter than ever, stutters again, one last white flash and it is dead. The warm light of the floor goes out with it and only the cold light of the windows stays. Somebody in a yellow hard hat comes with a ladder, climbs it until his head touches the ceiling, changes the bulb and goes away. It changes nothing in the game.",
        where: "One lobby, at night",
        chance: "One of the little surprises: see that entry."
    },
    {
        id: "window",
        cat: "events",
        name: "The window",
        text:
            "The windows are English sash windows: the upper sash with six panes stays, the lower one is a single pane that slides up behind it. Somebody walks up to a window and opens it, and through the gap you see the sky without any glass. It stays open for a minute or two, then somebody else in a black bowler hat comes and closes it. Only for the eyes.",
        where: "A queue of two or more people, any floor",
        chance: "One of the little surprises: see that entry."
    },
    {
        id: "painter",
        cat: "events",
        name: "The painter",
        text:
            "Somebody in a white overall and a paper hat, with a bucket and a brush, climbs the stairs and paints the railing of every flight red, from the ground floor to the top, with a \"Wet paint\" sign next to the stairs. When he is done he takes the lift down like everybody else. The railings stay red for the rest of the run. Very rare: nobody paints the stairs as often as the floors are cleaned.",
        where: "The stairs of one floor",
        chance: "One of the little surprises: see that entry."
    },
    {
        id: "quarrel",
        cat: "events",
        name: "The quarrel",
        text:
            "Two people who stand next to each other in a queue, one in crimson with a top hat and one in navy with a woolly hat, start an argument: first one speaks, then the other, at the end both at once. Then they make up, and go on waiting for the lift like everybody else. Only for the eyes.",
        where: "One lobby, any time",
        chance: "One of the little surprises: see that entry."
    },
    {
        id: "shopper",
        cat: "events",
        name: "Shopping",
        text:
            "Somebody who has just come in from the street waits for a car with a shopping bag in each hand, in a mustard coat and a straw hat: the shopping goes home. A guest like any other, only for the eyes.",
        where: "The ground floor, by day",
        chance: "One of the little surprises: see that entry."
    },
    {
        id: "courier",
        cat: "events",
        name: "The courier",
        text:
            "A courier in a brown uniform and a yellow cap waits for a car with a parcel held in front of his chest. A guest like any other, only for the eyes.",
        where: "The ground floor, by day",
        chance: "One of the little surprises: see that entry."
    },
    {
        id: "dogwalker",
        cat: "events",
        name: "The dog walker",
        text:
            "Somebody in a khaki fisherman's hat and an olive coat waits for a car with a small dog on a red leash at their feet. The dog wags its tail and trots on the spot. A guest like any other, only for the eyes.",
        where: "The ground floor, by day",
        chance: "A rare surprise: a few times in a long run."
    },
    {
        id: "nightshift",
        cat: "events",
        name: "The night shift",
        text:
            "At night somebody in a blue overall, a lit lamp on the forehead and a thermos in the hand waits for a car: tired, with sleepy eyes, going home after the shift. A guest like any other, only for the eyes.",
        where: "Any floor, at night",
        chance: "One of the little surprises: see that entry."
    },
    {
        id: "mop",
        cat: "events",
        name: "The cleaner",
        text:
            "A cleaner in a teal overall and a white cap comes in from the street with a mop and a bucket and mops the floor of every floor, the left lobby and the right one, walking across the shafts in full view: he puts the bucket down next to him, leaves a yellow \"wet floor\" sign behind, and climbs the stairs to the next floor. At the top he takes the lift down like everybody else. It takes a few minutes. A rare one: a few times in a long run.",
        where: "One lobby, any time",
        chance: "One of the little surprises: see that entry."
    },
    {
        id: "plant",
        cat: "events",
        name: "The plant",
        text:
            "Somebody in a straw hat and a green coat brings a potted plant, puts it down in a lobby and waters it. The plant stays there for the rest of the run: the building slowly gets greener.",
        where: "One lobby, by day",
        chance: "One of the little surprises: see that entry."
    },
    {
        id: "phone",
        cat: "people",
        name: "Phone guest",
        text:
            "Somebody who waits alone for a while takes out the phone: it is held in front of the chest, tilted, and the head is bowed over it with a smile. The waiting feels shorter while they look at it.",
        where: "Any floor, a guest who waits alone",
        chance: "One of the little surprises; early in a run about every 1 to 2 minutes."
    },
    {
        id: "charger",
        cat: "events",
        name: "The wall socket",
        text:
            "A guest whose phone has run flat walks to the wall socket at the end of the lobby, plugs the charger in and stands there with the phone on its cable. While the phone charges the guest does not wait for the car and the patience stops running; then the guest walks back to the doors, no calmer than before.",
        where: "One lobby; a guest who waits alone and is not yet fed up",
        chance: "One of the little surprises, a rare one: a few times in a long run."
    },
    {
        id: "power",
        cat: "events",
        name: "Power cut",
        text:
            "For 18 seconds every car stands still where it is, with whoever is inside: the riders panic (😱), the people waiting keep running out of patience. If the doors of a dead car are still open, whoever is inside runs out and takes the stairs (shouting \"Stairs, quick!\", not \"We are stuck!\"); people on wheels cannot, they stay inside and the doors finish closing: nobody is left trapped behind open doors. The building goes dim. Afterwards everything goes on as it was.",
        where: "A planned event of the run, from the third six minutes",
        chance: "Very rare: it takes part in the draw of the run events from 12:00 on, and never twice within 12 minutes."
    },
    {
        id: "double",
        cat: "events",
        name: "Two cars down",
        text:
            "Sometimes a breakdown takes a second car with it. Both finish their last trip, both need an engineer: click each, or buy the engineer on duty.",
        where: "In a building with three or more cars, from 12:00",
        chance: "30% of the breakdowns from 12:00 on (a breakdown comes about every 75 seconds)."
    },
    {
        id: "railing",
        cat: "people",
        name: "The railing jumper",
        text:
            "Now and then somebody who is fed up on the first floor does not bother with the stairs: they jump over the railing, land in the lobby dizzy and walk out. It counts as giving up, like the stairs. It never happens to a VIP, to somebody on wheels, or on any other floor. He wears dark clothes.",
        where: "The first floor",
        chance: "About one in five of the guests who give up there."
    },
    {
        id: "gaveup",
        cat: "events",
        name: "Taking the stairs",
        text:
            "Somebody runs out of patience and walks. It costs satisfaction, more when they were furious. Prevent it with coffee, kind words, indicators and faster lifts.",
        where: "When people wait too long",
        chance: "Whenever somebody's patience bar runs out."
    },
    {
        id: "complaint",
        cat: "events",
        name: "Complaint",
        text:
            "A guest on wheels who cannot take the stairs waited far too long and complains. It costs satisfaction.",
        where: "Wheelchairs, prams and trolleys",
        chance: "Whenever a guest who cannot take the stairs runs out of patience (once per guest)."
    }
];
