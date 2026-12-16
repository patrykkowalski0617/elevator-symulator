// The catalog: everything the game can do, in categories. People and events
// are discovered while playing (like the faces); actions and upgrades are
// always readable.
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
    always?: boolean; // readable from the start
}

export const CATALOG: Entry[] = [
    // ---- people ----------------------------------------------------------
    {
        id: "guest",
        cat: "people",
        name: "Guest",
        text:
            "Comes in, presses the button and waits. The further they travel, the more patience they have. The colour of the body shows the destination floor. The bar over the head is the patience left.",
        where: "Everywhere",
        always: true,
        chance: "Always: they are most of the crowd."
    },
    {
        id: "vip",
        cat: "people",
        name: "VIP",
        text:
            "Wears a crown and has little patience. Delivered within 40 seconds in total (waiting plus riding) pays 25 coins (more in the endless tower) and a lot of points. A trip over 75 seconds costs you satisfaction.",
        where: "Some levels, every now and then",
        chance: "Levels 3 to 7: on average one every 35, 50, 30, 25 and 40 seconds. None on levels 1 and 2."
    },
    {
        id: "late",
        cat: "people",
        name: "Latecomer",
        text:
            "Sprints for a car that is about to leave. Buy Polite riders, or the doors close in their face and they are annoyed.",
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
            "Gets in and slams four buttons at random, whether or not they are already lit, on any floor, up or down. Each button flares up in the cabin panel. He gets off at his own floor; the car visits the pressed floors on the way and then the ones that are left.",
        where: "From level 3",
        chance: "From level 3: on average one every 70 seconds."
    },
    {
        id: "tech",
        cat: "people",
        name: "Engineer",
        text:
            "Comes when you call him to a broken lift, climbs the stairs to the floor where it stands and repairs it there. Then the repaired car is his: it answers nobody else, he boards first and rides non-stop straight to the ground floor. Only somebody who is going to the ground floor too may get in with him; whoever waits to go up has to wait for another car. He never gives up waiting and does not count for the score.",
        where: "When a car breaks down",
        chance: "Appears after every breakdown, always."
    },

    // ---- actions ---------------------------------------------------------
    {
        id: "priority",
        cat: "actions",
        name: "Send a car",
        text:
            "Right-click a floor: it always works while the skill is ready. The car that can be there first (an empty one at once, a loaded one after it has delivered its riders, taking nobody new) runs there without stopping for anything else, and a gold star shows where, until the car arrives. Only then does the skill start to recharge (12 seconds). Use it before a rush hour, or for somebody who is about to give up.",
        where: "Right-click a floor",
        always: true
    },
    {
        id: "cheer",
        cat: "actions",
        name: "Cheer somebody up",
        text:
            "Click a waiting person: a kind word makes the patience bar grow. Everybody takes at most two, and the number next to the bar shows how many are left. Do not overdo it: too much and they scold and curse.",
        where: "Click a person",
        always: true
    },
    {
        id: "lift",
        cat: "actions",
        name: "Pick somebody up",
        text:
            "Press and drag a person: they dangle in the air and the lift cannot take them. Put them down and they are dizzy. Nobody can be held for long.",
        where: "Press and drag a person",
        always: true
    },
    {
        id: "panel",
        cat: "actions",
        name: "Cabin buttons",
        text:
            "The dots in the top left corner of a cabin are its floor buttons: one per floor, three to a row, the highest floors on top. A lit dot is a floor somebody has pressed. A naughty kid lights several at once.",
        where: "Every cabin",
        always: true
    },
    {
        id: "shop",
        cat: "actions",
        name: "Shop",
        text:
            "Spend coins on upgrades. Coins come from deliveries, VIPs, new faces and the rent from happy tenants, minus the electricity of the cars (4 coins a minute each). The small green or red number next to your coins is that running income per minute, without deliveries. Each level of an upgrade costs more. In the endless tower deliveries and VIPs pay two and a half times as much, so you can buy the whole shop on the way.",
        where: "The shop panel",
        always: true
    },

    // ---- upgrades (names and prices come from the shop) ----------------
    {
        id: "car",
        cat: "upgrades",
        name: "Extra car",
        text: "A new shaft with its own car. The strongest upgrade, and each car (the first one too) costs 4 coins a minute in electricity.",
        where: "Shop",
        always: true
    },
    {
        id: "doors",
        cat: "upgrades",
        name: "Faster door operators",
        text:
            "People get in and out faster. The doors get a metal trim (silver, then bright, then gold) and slide quicker.",
        where: "Shop",
        always: true
    },
    {
        id: "coffee",
        cat: "upgrades",
        name: "Lobby seating & coffee",
        text:
            "A coffee machine and a bench in the lobby: on the ground floor, then on every third floor, then on every floor. Whoever is nearly out of patience walks over, drinks a coffee (one at a time) and comes back calm.",
        where: "Shop",
        always: true
    },
    {
        id: "music",
        cat: "upgrades",
        name: "Elevator music",
        text:
            "A speaker on the ceiling of every lobby with notes floating out. Missed cars and teasing bother people less.",
        where: "Shop",
        always: true
    },
    {
        id: "sensor",
        cat: "upgrades",
        name: "Polite riders",
        text:
            "A plaque on the wall: please hold the door. Riders wait for people who are still walking up to the car.",
        where: "Shop",
        always: true
    },
    {
        id: "indicator",
        cat: "upgrades",
        name: "Hall indicators",
        text:
            "Level 1: arrows over the doors show which way a car comes. Level 2: also the floor of the nearest car. Level 3: also the time until it arrives. People wait calmer once a car is coming.",
        where: "Shop",
        always: true
    },
    {
        id: "maintenance",
        cat: "upgrades",
        name: "Maintenance contract",
        text:
            "A service closet in the lobby: the engineer is on site, so repairs start at once instead of after a call-out. Level 2: and he works faster.",
        where: "Shop",
        always: true
    },
    {
        id: "parking",
        cat: "upgrades",
        name: "Group control",
        text:
            "Idle cars wait where the next calls will come from. 15:00-18:00 (everybody comes home) all of them wait in the lobby, 6:00-9:00 (everybody leaves) they wait higher up, otherwise they are spread over the building with the first one in the lobby. After a fire alarm they stay in the lobby until the crowd is back. A panel in the lobby shows a lamp per car: amber moving, green parked, red broken.",
        where: "Shop",
        always: true
    },
    {
        id: "speed",
        cat: "upgrades",
        name: "High-speed drives",
        text:
            "Every car drives and brakes faster: each of the four levels adds a quarter to the top speed and to the acceleration (level 4: twice as fast). Short hops get quicker too, so a crowded building empties faster. Every car wears one blue chevron per level on its cabin, and a flash of light shows the upgrade. The express car keeps its own bonus on top.",
        where: "Shop",
        always: true
    },
    {
        id: "express",
        cat: "upgrades",
        name: "Express car",
        text:
            "The last car is marked with a red EXPRESS label on its doors, on every floor, and stops only in the lobby and on the floors you pick; its doors on the skipped floors are hatched dark, a red lamp marks the floors it serves. Click the doors of the express car on any floor to switch that stop on or off. Above every one of its doors there is a bar: the demand, that is how many people have a trip to or from that floor that the express car could carry (amber from four up). A long bar over hatched doors means a floor worth adding, a long bar over a red lamp means what you would cut off by switching it off, and no bar means the stop is wasted. New express cars start with the upper half of the building. Only people whose trip starts and ends at its stops ride it, everybody else takes the other cars: it relieves a crowded upper zone but takes a car from the middle floors. Level 2: it also runs faster (its label turns orange with a glint running over it and reads »EXPRESS»). It is always one car, the last. Needs 2+ cars.",
        where: "Shop, the express car doors",
        always: true
    },
    {
        id: "vipkey",
        cat: "upgrades",
        name: "VIP service key",
        text:
            "A key plate in the lobby. A car carrying only a VIP wears a gold EXPRESS strip and runs non-stop, and waiting VIPs are served first.",
        where: "Shop",
        always: true
    },

    // ---- events ----------------------------------------------------------
    {
        id: "flow",
        cat: "events",
        name: "Rush hours",
        text:
            "A residential house with a clock on the wall of the top floor, and windows. The day of a level runs from 4:00 to 20:00. 6:00-9:00: everybody leaves for work, the crowd is bigger and heads for the lobby. 15:00-18:00: everybody comes home, the crowd is bigger and heads up. In between it is calmer. In the rush hours the plate of the clock turns red, like the label of the express car. All windows show the same: blue-grey by day, grey at night. When the sun is down (before 6:20 and after 17:40) the hall lamps switch on (on or off, nothing in between) and the house dims slightly.",
        where: "Every level",
        chance: "Always. In the endless tower a day lasts four minutes and comes round again."
    },
    {
        id: "growth",
        cat: "events",
        name: "The tower grows",
        text:
            "In the Long Day the building grows by itself every six minutes: two more floors on top (5, 7, 9, 11, 13) and more people living in it. The crowd grows with it, and with the new floors come new guests: VIPs, people with prams and trolleys, kids, breakdowns and, in the tall tower, fire alarms. The first minute and a half is always the same and calm.",
        where: "The Long Day",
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
        chance: "From level 5: about a 35% to 45% chance that it happens once in a level (never in the first minute). On the endless level it comes about every 7 minutes."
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
