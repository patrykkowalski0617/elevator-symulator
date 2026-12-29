import { stampSay, sayZ, setSayOwner, sayEdge, lively } from "./sayOrder";
import { WinterWear } from "./Winter";
import { Carry } from "./Carry";
import { isSoundFrozen, isWhistlerSounding, panOfPerson, playAt, soundLength, stopSound, pickYawn, playYawn, yawnParts } from "../../game/sound";
import { catCoat } from "../../game/curiosities";
import { PizzaBoxes, Helmet, Bike, BikeFront, Pajamas, NightCap, PlumberKit, PlumberCap, CatPet, catImg, HandArm, Overalls } from "./NewLooks";

import { Attrs, attrKey, HeadWear } from "./Attrs";
import React, { useContext, useEffect, useRef, useState } from "react";
import {
    BuildingContext,
    ShaftActionsContext,
    CarCountContext
} from "../../context";
import { floorColor } from "../../style_mixin";
import {
    Container,
    StickManStyled,
    StickManHead,
    PhoneHeld,
    ShoppingBags,
    PaintKit,
    FlatCap,
    HeadGear,
    DogPet,
    Headphones,
    MusicNotes,
    Thermos,
    ThermosHolder,
    ParcelBox,
    PartyHat,
    CleanerKit,
    Above,
    MoodBubble,
    Say,
    PatienceBox,
    PatienceBar,
    Cheers,
    Walk,
    MoodBody,
    Cup,
    ChargePhone,
    Woof,
    Gear,
    FartCloud,
    Hat,
    STAIR_X,
    stairW,
    spotVars
} from "./StickManStyled";
import { BUILDING } from "../../layers";
import { yawnLoud } from "../../game/bedtime";
import { Mimic, holdFor } from "../../game/mimics";
import { useMimic } from "./useMimic";
import { t } from "../../i18n";
import { EGG_COLOR, EggLook, eggMirrored } from "../egg/EggLook";
import { EggMan } from "../../game/easteregg";

// people wear the exact hue of the wall of their floor, saturated (the wall is the pale one)
const vivid = lively;

/** the looks that are only something an ordinary guest does (or has done): he stays himself, with his backpack, suitcase and glasses */
const KEEPS_THINGS = ["music", "sniffle", "gas", "hop", "quarrel0", "quarrel1"];

// people are a little bigger than their layout box (the boxes and slots stay as they are)
const PERSON_SCALE = 1.12;
/** the sleepwalker's snore in parts: [sound, breath, its length when the recording is missing (s)] */
const SNORE_PARTS: Array<[string, "in" | "out", number]> = [
    ["snore1a", "in", 3.6],
    ["snore1b", "out", 2.9],
    ["snore2a", "in", 3.0],
    ["snore2b", "out", 2.1]
];
const IN_CAR_SCALE = 0.95; // inside the cabin, in front (at the walls, or alone or two): a little smaller than outside
const IN_CAR_SCALE_BACK = 0.86; // at the back of a crowded cabin: smaller still

// what the head looks like for each mood
export const FACES: { [mood: string]: string } = {
    calm: "🙂",
    santastairs: "😊",
    bored: "😐",
    impatient: "😒",
    annoyed: "😠",
    angry: "🤬",
    hopeful: "😃",
    chatting: "😀",
    disappointed: "😞",
    frustrated: "😤",
    furious: "😡",
    happy: "😄",
    relieved: "😌",
    squeezed: "😬",
    sleepy: "😴",
    tired: "😓",
    cheered: "😊",
    scolding: "😠",
    cursing: "🤬",
    quitting: "😮\u200d💨",
    stormoff: "🤬",
    leaving: "🙄",
    lifted: "😲",
    surprised: "😮",
    curious: "🤔",
    playful: "😜",
    flattered: "🥰",
    amused: "😆",
    confused: "😕",
    unamused: "😑",
    eyeroll: "🙄",
    irritated: "😒",
    dizzy: "😵",
    panic: "😱",
    fleeing: "😨",
    phone: "🙂",
    arguing: "😠",
    glaring: "😒",
    makeup: "🤗",
    worried: "😟",
    yawning: "🥱",
    crying: "😭",
    cool: "😎",
    yum: "😋",
    joking: "😉",
    laughing: "🤣",
    sneezing: "🤧",
    embarrassed: "😳",
    offended: "😠",
    jumper: "😤",
    jumping: "😆",
    rushing: "😅",
    coffee: "😌",
    pushy: "😏",
    naughty: "😜",
    balloon: "😢",
    shush: "🤫",
    complaining: "😤",
    cutting: "😇",
    working: "🙂",
    stink: "🤢",
    toot: "😳",
    // the new surprises (SCENES_PLAN.md)
    sleepwalk: "😴",
    whisper: "🤫",
    aww: "🥰",
    catspot: "😮",
    sniffing: "😋",
    drilled: "😤",
    drip: "😮",
    bell: "😄",
    woke: "😳"
};

// extra symbol floating next to the head
export const EXTRAS: { [mood: string]: string } = {
    chatting: "💬",
    furious: "💢",
    hopeful: "👀",
    sleepy: "💤",
    surprised: "❗",
    curious: "❓",
    playful: "✨",
    flattered: "💕",
    confused: "❓",
    dizzy: "💫",
    panic: "‼️",
    fleeing: "💨",
    arguing: "💢",
    jumping: "💨",
    pushy: "❗",
    offended: "❗",
    rushing: "💨",
    angry: "💢",
    quitting: "💨",
    stormoff: "💢",
    complaining: "💢",
    tired: "💦",
    cheered: "❤️",
    cursing: "💢",
    scolding: "💢",
    sleepwalk: "💤",
    aww: "💕",
    catspot: "❗",
    drilled: "💢",
    drip: "💦",
    bell: "🔔",
    woke: "❓"
};

// words said out loud: giving up gets its own, unmistakable line
// (a list: each person has their own words)
export const SAYS: { [mood: string]: string | string[] } = {
    // stuck inside a dead car
    panic: ["Help!", "We are stuck!", "Get me out!", "Somebody, anybody!", "It is so dark in here!"],
    // out of the car and running for the stairs
    fleeing: ["Stairs, quick!", "Not waiting for this elevator!", "I am out of here!", "Run, run!", "Never again!"],
    rushing: ["Wait!", "Hold the door!", "One second!"],
    naughty: ["Hehe!", "I press them all!", "Look, buttons!"],
    balloon: ["My balloon!", "Nooo, come back!", "Bye, balloon...", "Oh no, not my balloon!", "Up you go, little balloon...", "Wait, come back, please!"],
    shush: ["Shh, Biscuit!", "Quiet, boy!", "Sit. Good dog."],
    complaining: ["I want to see the manager!", "This is outrageous!", "I am filing a complaint!", "Is anybody coming?!"],
    cutting: ["Excuse me, baby on board!", "Sorry, the stroller!", "Coming through!"],
    irritated: ["Hey, we were first!", "The line starts back there!", "Seriously?"],
    pushy: ["Just one more!", "Room for one?", "I'll squeeze in!"],
    crying: ["Sniff...", "I want to go home...", "Please, somebody...", "I am scared..."],
    laughing: ["Hahaha!", "Good one!", "Ha ha ha!", "Stop it, my sides!"],
    sneezing: ["Ah-CHOO!", "Achoo!", "Atchooo!"],
    embarrassed: ["Sorry!", "Excuse me...", "Oops, sorry."],
    offended: ["Excuse you!", "Cover your mouth!", "Ew!", "Use a tissue!"],
    stink: ["Ew, what is that smell?!", "Who did that?!", "Ugh, my eyes are watering!", "Is something dead in here?", "Open a window!", "I cannot breathe!", "Disgusting!", "Phew, that reeks!"],
    cool: ["Made it!", "Just in time."],
    jumper: ["Not waiting any longer!", "I am taking a shortcut!", "Stairs? Too slow!"],
    jumping: ["Geronimo!", "Wheee!", "Here I go!"],
    dizzy: ["Ouch... I am fine!", "Whoa, the room spins", "Nailed it... I think"],
    quitting: "Stairs, then.",
    santastairs: ["It is nothing, I will take the stairs!", "No problem, the stairs are good for the reindeer legs!"], // Santa gives up with a smile (a mood of its own, drawn only for him)
    stormoff: "Taking the stairs!",
    // said to the player, the manager of the elevators
    cheered: [
        "Thanks, that helps!",
        "Oh, thanks!",
        "Nice of you!",
        "Thanks, boss!",
        "You run a kind lift!",
        "Okay, I trust you.",
        "Thanks, I'll wait.",
        "Best elevator manager ever!",
        "You made my day!",
        "Thanks for noticing me!",
        "I feel better now.",
        "Good service here!",
        "You keep this tower moving!",
        "Fine, I'll be patient.",
        "So the car is coming?"
    ],
    flattered: "Aww, thanks!",
    scolding: ["Hey, stop that!", "That's enough!", "Quit it!", "I'm waiting!"],
    cursing: ["#@%&!", "You pest!", "Get lost!", "Bleep off!", "Go away!!"],
    // the new surprises (SCENES_PLAN.md): plain words only, the voice says them (voice.ts)
    sleepwalk: ["Five more minutes...", "Mmm... pancakes...", "Not now, mother...", "Where is my teddy...", "The elevator... is a boat..."],
    whisper: ["Shh, don't wake him!", "Is he asleep?", "Let him be.", "Never wake a sleepwalker."],
    woke: ["Where... am I?", "How did I get here?", "Oh no, my pajamas!"],
    aww: ["Aww!", "Aww, look!", "Welcome home, kitty!", "So sweet!"],
    catspot: ["A cat!", "Kitty!", "Whose cat is this?", "Aww, look!", "Here, kitty kitty!", "Was that a cat?"],
    sniffing: ["Mmm, pizza!", "Is that for me?", "Pepperoni?", "Now I'm hungry.", "That smells so good!", "Lucky neighbors!", "Extra cheese?", "I want one too!"],
    drilled: ["Again?!", "Not now!", "Every single day...", "My ears!", "Is he building a tunnel?", "Can you hear that?"],
    drip: ["Is it raining in here?!", "Not again...", "The ceiling is leaking!", "Somebody call a plumber!", "Drip, drip, drip..."],
    bell: ["Ding ding! Thanks!", "Thank you! Ding ding!"]
};

// The characters say who they are when they walk in: one line, once, so that the tower is full of people and not of stick figures.
// Ordinary people say nothing (there are many of them); in a crowd only some speak.
export const GREETINGS: { [who: string]: string[] } = {
    vip: ["Do you know who I am?", "Penthouse, please.", "I have a meeting."],
    tourlead: ["This way, please!", "Lovely views up there!", "Stay together, please!"],
    elder: ["In my day we took the stairs.", "No rush, dear.", "Lovely day, isn't it?"],
    courier: ["Parcel for upstairs!", "Sign here, please."],
    nighthome: ["Long night...", "Bed. Now."],
    nightout: ["Another night shift...", "Coffee, coffee."],
    dog: ["Sit, Biscuit!", "Good boy!", "Walkies!"],
    inspector: ["Hm.", "Interesting...", "*scribbles*"],
    music: ["♪ ♫ ♪", "*hums along*", "Ooh, this one!"],
    party: ["Party time!", "Is it this floor?", "I brought cake!"],
    cart: ["Mind your toes!", "Heavy one!"],
    shopper: ["The ice cream is melting!", "Groceries!"],
    kid: ["Can I press the buttons?", "Weee!"],
    pizza: ["Pizza delivery!", "Still hot!", "Who ordered the pepperoni?"],
    pizzaback: ["Enjoy your meal!", "Next stop, the street.", "Back to the oven!"],
    cyclist: ["Excuse me, bike coming through!", "Ding ding!", "Mind the wheel!", "Off to work!"],
    plumber: ["Here we go.", "Where is the leak?", "Pipes, pipes, pipes."],
    plumberback: ["Fixed!", "All dry now.", "Good as new."],
    catlady: ["Say hello, kitty.", "My little rascal.", "No more running away, you."],
    santa: ["Ho ho ho! Merry Christmas!", "Have you all been good?", "Ho ho ho! Presents for everybody!", "Is this the way to the chimney?", "Ho ho ho, I am a little late this year!", "Who wants a present?", "Ho ho, mind the sack, children!", "Merry Christmas, everybody!"]
};
export const greetingOf = (d: { vip?: boolean; kind?: string; look?: string; bags?: boolean; pet?: string; destination: number }, seed: number): string | undefined => {
    const who = d.vip
        ? "vip"
        : d.kind === "elder" || d.kind === "kid" || d.kind === "cart" || d.kind === "santa"
        ? d.kind
        : d.look === "night"
        ? d.destination === 0
            ? "nightout"
            : "nighthome"
        : d.look === "party"
        ? seed % 3 === 0
            ? "party"
            : undefined
        : d.bags
        ? "shopper"
        : d.look === "tourlead" || d.look === "courier" || d.look === "dog" || d.look === "inspector" || d.look === "music" || d.look === "pizza" || d.look === "pizzaback" || d.look === "cyclist" || d.look === "plumber" || d.look === "plumberback"
        ? d.look
        : d.pet === "catarms"
        ? "catlady"
        : undefined;
    const lines = who ? GREETINGS[who] : undefined;
    return lines ? lines[seed % lines.length] : undefined;
};
const GREET_MS = 4500;
const useGreeting = (fresh: boolean, line: string | undefined) => {
    const [shown, setShown] = useState(fresh ? line : undefined);
    useEffect(() => {
        if (!shown) {
            return;
        }
        const t = window.setTimeout(() => setShown(undefined), GREET_MS);
        return () => window.clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return shown;
};

// a speech bubble stays on for a good while after the words were said
const SAY_HOLD_MS = 5000;
export const useHeldSay = (mood: string | undefined, seed: number, kind?: string) => {
    const now = say(mood, seed, kind);
    const [held, setHeld] = useState<string | undefined>(now);
    useEffect(() => {
        if (now) {
            setHeld(now);
            return;
        }
        if (mood === "glaring") {
            // in an argument the bubbles go by turns: the one who is listening says nothing
            setHeld(undefined);
            return;
        }
        const t = window.setTimeout(() => setHeld(undefined), SAY_HOLD_MS);
        return () => window.clearTimeout(t);
    }, [now]);
    return now || held;
};

// Santa says only what Santa would say: wherever another guest would grumble, argue, sneeze or curse, he laughs or blesses (the moods that have no words stay silent)
export const SANTA_SAYS: { [mood: string]: string | string[] } = {
    panic: ["Ho ho... hold on, everybody!", "Do not worry, the reindeer are near!", "Stay calm, children, I have a flashlight!", "Ho ho, the elves will fix it!"],
    fleeing: ["Ho ho, mind the stairs!", "Easy, easy, children!", "Walk, do not run, ho ho!"],
    complaining: ["Ho ho ho, I can wait.", "Patience, patience, ho ho.", "The sleigh was slower, ho ho!"],
    irritated: ["Ho ho, there is room for everybody!", "Everybody gets a turn, ho ho!"],
    // what he says when the player teases him: only laughter and kind words
    laughing: ["Ho ho ho!", "Ho ho ho! Merry Christmas!", "Ha ha, you tickle my beard!", "Ho ho ho, what a joker!", "Ho ho, you made my belly shake!", "Ho ho ho, put it on the list!", "Ho ho, that is a good one!", "Ho ho ho! Even the reindeer laugh!"],
    cheered: ["Ho ho ho, thank you!", "Merry Christmas to you too!", "What a kind soul, ho ho!", "You are on the nice list!", "Ho ho, bless you, dear!", "A present for you next year!", "Warms my heart, ho ho!", "Ho ho, the nicest elevator in town!"],
    flattered: ["Ho ho, you are kind!", "Oh, you flatter an old man, ho ho!", "Ho ho, my beard blushes!", "Ho ho, I should write that down!", "You made my day, ho ho ho!", "Ho ho, the elves will hear of this!"],
    crying: ["Ho... ho... it will be fine.", "Ho ho, do not be afraid, children."],
    scolding: ["Ho ho, be good now!"],
    cursing: ["Ho ho, be good now!"]
};
export const SANTA_DEFAULT = ["Ho ho ho!", "Merry Christmas!", "Have you been good?", "Ho ho ho! Merry Christmas!", "Ho ho, what a lovely building!", "Is it snowing yet?", "Where did I park the sleigh?", "The reindeer are waiting on the roof!"];
export const say = (mood: string | undefined, seed: number, kind?: string) => {
    let s = mood ? SAYS[mood] : undefined;
    if (kind === "santa" && s) {
        s = SANTA_SAYS[mood as string] || (mood === "santastairs" ? s : SANTA_DEFAULT);
    }
    return Array.isArray(s) ? s[seed % s.length] : s;
};

type StickManProps = {
    data: {
        id?: number;
        mood?: string;
        side?: string;
        frac?: number;
        floor?: number;
        vip?: boolean;
        kind?: string;
        patience?: number;
        cheers?: number;
        cheerReady?: boolean;
        bags?: boolean;
        paint?: boolean;
        parcel?: boolean;
        look?: string;
        line?: string; // a joke or a quarrel: the line this person says now
        late?: boolean;
        barking?: boolean;
        sneezeWind?: boolean; // the sniffler is about to sneeze: the head swells
        noBalloon?: boolean; // a kid whose balloon has flown away
        yawnNo?: number; // which of the recorded yawns this one is (Bedtime decides it; otherwise it is drawn here)
        thingsSide?: string; // in the cabin: the side of the lobby he came from, so that what he carries does not change hands
        lifeState: string;
        destination: number;
        carId: number | null;
        placeInCar: number | null;
        row?: number; // in the cabin: 0 in front (at the walls, or alone), 1 at the back, 2 right at the back (four people)
        depth?: number; // in the cabin: how late they boarded (the later, the more in front)
        fromCar?: number; // the engineer who rode up: the car he stepped out of
        errand?: { to: number; s: number }; // a guest of the queue who goes to the window and back (percent of the lobby, seconds)
        hand?: number; // holding hands with the next one (0) or the one before (1) of the same party, in line
        pet?: string; // "cat" at the feet, "catarms" in the arms
        talking?: boolean; // the easter egg: his recorded line sounds now
    };
    index: number;
};

// position on a flight of stairs: set inline, it changes every frame and
// must not mint a new CSS class each time
const stairsPlace = (frac: number, flip: boolean): React.CSSProperties => {
    const t = flip ? 1 - frac : frac;
    return {
        left: STAIR_X + stairW() * t,
        bottom: `${frac * 100}%`,
        transition: "none"
    };
};

/** which of the men of the easter eggs this is (0: none) */
const eggOf = (look?: string): EggMan | 0 => (look === "egg1" ? 1 : look === "egg2" ? 2 : look === "egg3" ? 3 : 0);

/** what the person feels: the mood of the simulation, with the ways of a few characters. (Kept out of the component: the lint of the hooks gives up on a
 *  component with too many branches, and calls every hook in it conditional) */
const feelingOf = (data: StickManProps["data"], index: number): string | undefined => {
    const { mood, id } = data;
    const n = id !== undefined ? id : index;
    // the night shift is always tired (a yawn, and only now and then a real sleep)
    if (data.look === "night" && (mood === "calm" || mood === "bored" || !mood)) {
        return n % 4 === 0 ? "sleepy" : n % 4 === 1 ? "yawning" : "tired";
    }
    // the two men of the easter egg keep a straight face (theirs is a photograph)
    if (eggOf(data.look)) {
        return "calm";
    }
    return data.kind === "santa" && (mood === "quitting" || mood === "stormoff") ? "santastairs" : mood;
};

/** what the game would have them say (the men of the easter egg have recordings instead) */
const wordsOf = (egg: number, line: string | undefined, said: string | undefined | null, greeting: string | undefined | null) => (egg ? "" : line || said || greeting || "");

/** the mood the bubble is said in (the dialogue manager and the voice); a quarrel keeps its own, so that it sounds and ranks as one. (Out of the component, as above) */
const sayMood = (line: string | undefined, said: string | undefined, mood: string | undefined) => (!line ? (said ? mood : "greeting") : mood === "arguing" || mood === "makeup" ? mood : "talking");

/** the hats of the characters. (Out of the component: every condition in it doubles the paths the lint of the hooks counts, see below) */
const hatsOf = (data: StickManProps["data"], id: number | undefined, color: string) => (
    <>
        {data.look === "courier" ? <FlatCap tone={2} /> : null}
        {data.look === "quarrel0" ? <HeadGear gear="top" /> : null}
        {data.look === "quarrel1" ? <HeadGear gear="beanie" /> : null}
        {data.bags ? <HeadGear gear="sun" /> : null}
        {data.look === "dog" ? <HeadGear gear="bucket" /> : null}
        {data.look === "inspector" ? <HeadGear gear="bowler" /> : null}
        {data.look === "party" ? <PartyHat /> : null}
        {data.look === "cleaner" ? <FlatCap tone={3} /> : null}
        {data.look === "pizza" || data.look === "pizzaback" ? <FlatCap tone={0} /> : null}
        {data.look === "cyclist" ? <Helmet data-v={((id || 0) >>> 0) % 4} /> : null}
        {data.look === "sleeper" ? <NightCap data-v={((id || 0) >>> 1) % 3} style={{ ["--pj" as any]: color } as React.CSSProperties} /> : null}
        {data.look === "plumber" || data.look === "plumberback" ? <PlumberCap /> : null}
    </>
);

/** the color of the body */
const bodyColorOf = (data: StickManProps["data"], numberOfFloors: number, destination: number): string => {
    const { id } = data;
    const egg = eggOf(data.look);
    if (egg) {
        return EGG_COLOR[egg];
    }
    // the engineer wears orange overalls
    // the typical characters have clothes of their own; the behaviours (quarrel, gas, sniffle, headphones, phone...) are done by an ordinary guest, so the body keeps the color of the floor
    const roleColor: { [look: string]: string } = {
        courier: "#7a4b24",
        party: "#d81b8a",
        dog: "#7a8f3b",
        night: "#2c4f86",
        inspector: "#2b2b30",
        cleaner: "#2f8f9d",
        pizza: "#c62828",
        pizzaback: "#c62828",
        cyclist: "#cddc39", // a high-visibility vest
        plumber: "#d32f2f", // a red shirt (the blue overalls are drawn over it: Overalls)
        plumberback: "#d32f2f",
        sleeper: ["#4f5dff", "#00b39a", "#ff4f9a"][((id || 0) >>> 0) % 3] // the pajamas, bright, so that he stands out in the night lobby (their pattern is drawn over them)
    };
    return data.kind === "tech"
            ? "#e8791c"
            : data.kind === "santa"
            ? "#c8202a" // Santa: a red coat (the hat, the beard and the belt are in Attrs, the sack is his gear)
            : data.vip
            ? "#3d4352" // the VIP and the investors: a gray suit, a red tie (Attrs) and a briefcase
            : (data.look && roleColor[data.look]) || vivid(floorColor({ numberOfFloors, floorNumber: destination }));
};

/** whose balloon this is (only a kid carries one). A function of its own on purpose: every condition written inside StickMan doubles the paths that
 * the rules-of-hooks check counts, and past 2^53 of them it calls every hook "conditional" and the game does not compile. Keep new ones out here. */
const kidBalloonOf = (data: StickManProps["data"]) => (data.kind === "kid" ? data.id : undefined);

/** the green cloud of the smelly guest: once let go it stays until it has thinned out by itself (the face may end sooner: the game can be
 *  faster than the picture), on the side of his back at that moment, so it never jumps over to the other side of him */
const useCloud = (mood: string | undefined, facesLeft: boolean): { toLeft: boolean } | null => {
    const cloud = useRef<{ toLeft: boolean } | null>(null);
    if (mood === "toot" && !cloud.current) {
        cloud.current = { toLeft: facesLeft };
    }
    return cloud.current;
};

const StickMan = ({ data, index }: StickManProps) => {
    const { numberOfFloors, carWidth, paused, isDemo } = useContext(BuildingContext);
    const { pokePassenger } = useContext(ShaftActionsContext);
    const numberOfCars = useContext(CarCountContext);
    // press = poke, press and drag / hold = pick up a little
    const press = useRef<{
        x: number;
        y: number;
        lifted: boolean;
        timer: number;
    } | null>(null);
    const {
        lifeState,
        destination,
        carId,
        placeInCar,
        row = 0,
        depth = 0,
        id,
        side,
        frac,
        floor,
        patience,
        cheers,
        cheerReady
    } = data;
    // what the face shows: a yawn or a sneeze that has begun is finished first (game/mimics.ts)
    const { mood, mimic, carriedStyle } = useMimic(id, feelingOf(data, index), paused, isDemo);
    // an ordinary guest, with no character of his own: only he gets the things of Carry. What he does for a while (BEHAVIOURS) takes nothing from him
    const plain = (!data.look || KEEPS_THINGS.includes(data.look)) && !data.vip && !data.late && !data.bags && !data.parcel && !data.paint && (!data.kind || data.kind === "person");
    // the way the person faces: the front of a chair, a stroller or a bike points the way he goes
    const facesLeft = (() => {
        if (lifeState === "stairs") {
            const up = data.destination > (floor || 0);
            const flipped = floor !== undefined && floor % 2 === 1;
            return !(up !== flipped);
        }
        if (lifeState === "give-up") {
            return true; // the stairs are on the left
        }
        if (lifeState === "exiting") {
            return side !== "right";
        }
        if (lifeState === "wait-for-car" || lifeState === "get-into-car") {
            return side === "right"; // towards the shafts
        }
        return false;
    })();
    const cloud = useCloud(mood, facesLeft);
    // what he carries: on the way out and on the stairs it turns with him; in the cabin it stays as it was in his lobby
    const thingsSide = lifeState === "exiting" || lifeState === "stairs" || lifeState === "give-up" ? (facesLeft ? "right" : "left") : data.thingsSide || side;
    // looking at the phone, the head is bowed (and what is worn on it turns with it)
    const phoneNow = mood === "phone";
    // the head is bowed over the phone: whatever is worn on it turns with it (the same turn as the music lover's headphones)
    const bowStyle: React.CSSProperties | undefined = phoneNow ? { transform: `rotate(${side === "right" ? -24 : 24}deg)`, transformOrigin: "6px 13px" } : undefined;
    // the railing painter whistles on his ride down (game/sound.ts plays the tune, see scenes.tsx): the lips are pursed (😗) while it sounds
    const whistler = !!data.paint;
    const [pursed, setPursed] = useState(false);
    useEffect(() => {
        if (!whistler) {
            return;
        }
        let timer = 0;
        const pucker = (on: boolean) => {
            setPursed(on && isWhistlerSounding() && !isSoundFrozen());
            timer = window.setTimeout(() => pucker(!on), on ? 200 + Math.random() * 350 : 150 + Math.random() * 250);
        };
        pucker(true);
        return () => window.clearTimeout(timer);
    }, [whistler]);
    // A YAWN: the head grows for as long as the recorded breath in lasts and shrinks for as long as the breath out does (sound.ts, playYawn). Somebody who goes on
    // yawning rests for a while and yawns again
    // (whether a yawn may be cut, and by what, is decided in game/mimics.ts; it also remembers the yawn of one who is drawn anew in a car in the middle of it)
    const [yawn, setYawn] = useState<{ a: number; b: number; skip?: number } | null>(null);
    const drawnYawn = useRef<Mimic["yawn"]>(undefined);
    useEffect(() => {
        if (mood !== "yawning" || paused) {
            return undefined; // (in a pause the picture stands still, and goes on from there)
        }
        let timer = 0;
        let no = mimic.restUntil ? undefined : data.yawnNo;
        const begin = () => {
            const now = performance.now();
            if (!mimic.yawn) {
                const n = no === undefined ? pickYawn() : no;
                const { a, b } = yawnParts(n);
                mimic.yawn = { no: n, at: now, s: a + b, stop: playYawn(n, panOfPerson(id), yawnLoud()) };
                holdFor(mimic, (a + b) * 1000, now);
            }
            no = undefined;
            const going = mimic.yawn;
            const skip = (now - going.at) / 1000;
            if (drawnYawn.current !== going) {
                drawnYawn.current = going;
                setYawn({ ...yawnParts(going.no), skip });
            }
            timer = window.setTimeout(rest, Math.max(0, going.s - skip) * 1000);
        };
        const rest = () => {
            mimic.yawn = undefined;
            drawnYawn.current = undefined;
            setYawn(null);
            const gap = 5000 + Math.random() * 4000;
            mimic.restUntil = performance.now() + gap;
            timer = window.setTimeout(begin, gap);
        };
        const wait = mimic.yawn ? 0 : mimic.restUntil - performance.now();
        if (wait > 0) {
            timer = window.setTimeout(begin, wait);
        } else {
            begin();
        }
        return () => {
            window.clearTimeout(timer);
            if (mimic.shown !== "yawning") {
                drawnYawn.current = undefined;
                setYawn(null);
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mood === "yawning", paused]);
    useEffect(() => {
        // the cyclist's bell, the lost cat's meow (a click: engine poke)
        if (mood === "bell") {
            playAt("bell", panOfPerson(id));
        }
        if (mood === "aww" && data.pet) {
            playAt("meow", panOfPerson(id));
        }
    }, [mood]);
    const egg = eggOf(data.look);
    const said = useHeldSay(mood, id !== undefined ? id : index, data.kind);
    // a role line when somebody walks in (only the characters: see GREETINGS)
    const greeting = useGreeting(lifeState === "wait-for-car", greetingOf(data, id !== undefined ? id : index));
    // the dialogue manager decides whether the words get a bubble now (see sayOrder.ts)
    const talk = stampSay(
        id !== undefined ? id : -1 - index,
        wordsOf(egg, data.line, said, greeting),
        mood === "arguing" || mood === "joking",
        {
            mood: sayMood(data.line, said, mood),
            kind: data.kind,
            look: data.look,
            vip: data.vip,
            side
        },
        data.carId !== null && data.carId !== undefined && lifeState === "in-car" ? `car${data.carId}` : `floor${data.floor}`
    );

    // the easter egg: a photographed face, clothes of its own, no voice of the game and no bubble of the game (its lines are recordings: EggSpeech)
    const color = bodyColorOf(data, numberOfFloors, destination);

    setSayOwner(id !== undefined ? id : -1 - index, color);
    const sayId = id !== undefined ? id : -1 - index;

    // somebody who shows up on a floor walks in from the edge of the building
    const cameFromOutside = useRef(lifeState === "wait-for-car").current;
    const [arrived, setArrived] = useState(!cameFromOutside);
    useEffect(() => {
        if (arrived) {
            return;
        }
        let second = 0;
        const first = requestAnimationFrame(() => {
            second = requestAnimationFrame(() => setArrived(true));
        });
        return () => {
            cancelAnimationFrame(first);
            cancelAnimationFrame(second);
        };
    }, [arrived]);

    // the cyclist's freewheel ticks while he walks the bike over a floor: walking in from the street, into the car, out of it
    // (not on the stairs, where the bike is on his shoulder, and not in the car)
    const walkIn = useRef(cameFromOutside);
    // on the stairs and on the way to them the bike is on his shoulder (drawn on him); otherwise it stands or rolls at his side
    const bikeCarried = lifeState === "stairs" || lifeState === "give-up";
    const [rolling, setRolling] = useState(false);
    useEffect(() => {
        if (data.look !== "cyclist") {
            return;
        }
        const s = lifeState === "exiting" ? 5 : lifeState === "get-into-car" ? 0.6 : lifeState === "wait-for-car" && walkIn.current ? 1.8 : 0;
        walkIn.current = false;
        if (!s) {
            return;
        }
        setRolling(true);
        const end = Date.now() + s * 1000;
        let timer = 0;
        const tick = () => {
            if (!isSoundFrozen()) {
                playAt("freewheel", panOfPerson(id), true);
            }
            if (Date.now() + 920 < end) {
                timer = window.setTimeout(tick, 920);
            }
        };
        tick();
        const stop = window.setTimeout(() => setRolling(false), s * 1000);
        return () => {
            window.clearTimeout(timer);
            window.clearTimeout(stop);
            setRolling(false);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lifeState, data.look]);
    // the sleepwalker snores while he stands asleep (by the doors, or in the car): breath in 1, out 1, in 2, out 2, round and round. Every breath in
    // he leans back (away from his arms), pivoting on his feet, and every breath out he comes back upright, in step with the recording
    const asleep = data.look === "sleeper" && mood === "sleepwalk";
    const standing = lifeState === "in-car" || lifeState === "wait-for-car";
    const [breath, setBreath] = useState<{ phase: "in" | "out"; s: number } | null>(null);
    useEffect(() => {
        if (!asleep || !standing) {
            return;
        }
        let i = 0;
        let timer = 0;
        const step = () => {
            const [part, phase, fallback] = SNORE_PARTS[i % SNORE_PARTS.length];
            i++;
            const s = soundLength(part) || fallback;
            setBreath({ phase, s });
            if (!isSoundFrozen()) {
                playAt(part, panOfPerson(id), true);
            }
            timer = window.setTimeout(step, s * 1000);
        };
        // (walking in from the street he does not breathe like that yet: he starts once he stands)
        timer = window.setTimeout(step, lifeState === "wait-for-car" && cameFromOutside ? 2200 : 400);
        return () => {
            window.clearTimeout(timer);
            setBreath(null);
            SNORE_PARTS.forEach(p => stopSound(p[0], 0.3));
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [asleep, standing]);
    const lean = breath && breath.phase === "in" ? (facesLeft ? 6 : -6) : 0;
    // the cat's own sounds now and then, while it is on the screen: a meow when it walks with somebody, a purr in the lady's arms
    useEffect(() => {
        if (!data.pet) {
            return;
        }
        const sound = data.pet === "catarms" ? "purr" : "meow";
        let timer = 0;
        const next = () => {
            if (!isSoundFrozen()) {
                playAt(sound, panOfPerson(id));
            }
            timer = window.setTimeout(next, 10000 + Math.random() * 10000);
        };
        timer = window.setTimeout(next, 1500 + Math.random() * 4000);
        return () => window.clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.pet]);

    const lift = () => {
        if (press.current && !press.current.lifted && id !== undefined) {
            press.current.lifted = true;
            pokePassenger(id, "lift");
        }
    };
    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (id === undefined || lifeState === "exiting") {
            return;
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        press.current = {
            x: e.clientX,
            y: e.clientY,
            lifted: false,
            timer: window.setTimeout(lift, 260)
        };
    };
    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const start = press.current;
        if (
            start &&
            !start.lifted &&
            Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4
        ) {
            lift();
        }
    };
    const onPointerEnd = () => {
        const start = press.current;
        press.current = null;
        if (!start || id === undefined) {
            return;
        }
        window.clearTimeout(start.timer);
        pokePassenger(id, start.lifted ? "drop" : "click");
    };

    return (
        <Container
            data-person="1"
            data-pid={id}
            data-incar={lifeState === "in-car" ? "1" : undefined}
            data-look={data.look || (data.vip ? "vip" : data.late ? "late" : data.kind) || undefined}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            index={index}
            lifeState={lifeState}
            carWidth={carWidth}
            carId={carId}
            placeInCar={placeInCar}
            row={row}
            depth={depth}
            fromCar={data.fromCar}
            carsToRight={numberOfCars - (carId === null ? 0 : carId)}
            mood={mood}
            arriving={!arrived}
            frac={frac}
            flip={floor !== undefined && floor % 2 === 1}
            atFloor={floor}
            errand={data.errand ? data.errand.s : undefined}
            style={{
                ...(data.errand ? ({ "--eb": `calc(${data.errand.to}% - 5px)`, "--ea": (side || "left") === "right" ? "calc(10px + var(--spot15))" : "calc(100% - 24px - var(--spot15))" } as React.CSSProperties) : null),
                // red only when the patience is nearly gone (the bar is red), whatever the mood
                ...(patience !== undefined && patience < 0.25 ? { filter: "drop-shadow(0 0 3px #f22)" } : null),
                ...spotVars(index, (id !== undefined ? id : index) % 9),
                ...(lifeState === "stairs"
                    ? stairsPlace(frac || 0, floor !== undefined && floor % 2 === 1)
                    : null)
            }}
            side={side || "left"}
            kind={data.kind}
            dog={data.look === "dog"}
            speaking={talk ? sayZ(id !== undefined ? id : -1 - index) || BUILDING.speech : 0}
            seed={(id !== undefined ? id : index) % 9}
        >
            <MoodBody
                mood={["wait-for-car", "get-into-car", "kill", "in-car"].includes(lifeState) ? mood : undefined}
                seed={(id !== undefined ? id : index) % 9}
                style={carriedStyle}
            >
            {lifeState === "at-charge" ? (
                <ChargePhone>
                    <i />
                </ChargePhone>
            ) : null}
            {cloud ? <FartCloud toLeft={cloud.toLeft}><b /><b /><b /></FartCloud> : null}
            {data.kind === "wheelchair" ||
            data.kind === "stroller" ||
            data.kind === "cart" ||
            data.kind === "tech" ||
            data.kind === "elder" ||
            data.kind === "santa" ||
            (data.kind === "kid" && !data.noBalloon) ? (
                <Gear kind={data.kind} faceLeft={facesLeft} data-kid-balloon={kidBalloonOf(data)} />
            ) : null}
            <Walk
                walking={
                    cameFromOutside ||
                    lifeState === "give-up" ||
                    lifeState === "flee" ||
                    lifeState === "to-coffee" ||
                    lifeState === "from-coffee" ||
                    lifeState === "to-charge" ||
                    lifeState === "from-charge"
                }
                climbing={
                    lifeState === "stairs" ||
                    lifeState === "repair" ||
                    lifeState.indexOf("exiting") === 0
                }
            >
                {/* a kid is smaller: scaled inside, so mood animations do not undo it */}
                <div
                    style={{
                        // a little smaller in the cabin, and back to the full size on getting off
                        transform: `scale(${(data.kind === "kid" ? 0.75 : 1) * (lifeState === "in-car" || lifeState === "get-into-car" ? (row === 0 ? IN_CAR_SCALE : IN_CAR_SCALE_BACK) : PERSON_SCALE)})${lean ? ` rotate(${lean}deg)` : ""}`,
                        transformOrigin: "bottom center",
                        // (the sleepwalker's breath: the lean takes as long as the breath that sounds)
                        transition: breath ? `transform ${breath.s}s ease-in-out` : "transform 0.6s ease-in-out"
                    }}
                >
                    <StickManStyled color={color}>
                        <StickManHead style={mood === "sneezing" ? carriedStyle : undefined} data-nod={data.look === "music" ? "1" : undefined} nod={data.look === "music"} laugh={mood === "laughing"} yawn={yawn || undefined} sneeze={mood === "sneezing"} wind={!!data.sneezeWind && mood !== "sneezing"}
                            body={
                                <>
                            <Attrs part="body" k={attrKey({ kind: data.kind, vip: data.vip, look: data.look, late: data.late })} bow={bowStyle} />
                            {lifeState === "at-coffee" ? (
                                <Cup>
                                    <i />
                                    <i />
                                    <i />
                                </Cup>
                            ) : null}
                            {data.bags ? <ShoppingBags /> : null}
                            {data.paint ? <PaintKit /> : null}
                            {data.parcel ? <ParcelBox /> : null}
                            <HeadWear bow={bowStyle}>
                                {egg ? null : <WinterWear part="body" id={data.id} kind={data.kind} look={data.look} bags={data.bags} bow={bowStyle} color={color} />}
                                <Carry part="body" id={data.id} plain={plain} side={thingsSide} bow={bowStyle} />
                            </HeadWear>
                            {data.look === "dog" ? <DogPet barking={data.barking}><s />{data.barking ? <Woof>{t("Woof!")}</Woof> : null}</DogPet> : null}
                            {data.look === "cleaner" ? <CleanerKit /> : null}
                            {data.look === "pizza" ? <PizzaBoxes data-v={[1, 1, 2, 1, 3][((id || 0) >>> 0) % 5]} data-can={((id || 0) >>> 0) % 4 === 1 ? "" : undefined} data-level={mood === "lifted" ? "" : undefined} /> : null}
                            {data.look === "plumber" || data.look === "plumberback" ? <Overalls /> : null}
                            {data.look === "plumber" || data.look === "plumberback" ? <PlumberKit /> : null}
                            {data.look === "sleeper" ? <Pajamas data-v={((id || 0) >>> 0) % 3} data-left={facesLeft ? "" : undefined} style={{ ["--pj" as any]: color } as React.CSSProperties} /> : null}
                            {/* lifted, the cyclist lets go of his bike (it stays standing, below MoodBody) and the cat jumps out of the arms (they are never carried through the air) */}
                            {/* walked right at his side (drawn across his body); on the way to the stairs and on them, on his shoulder */}
                            {/* in the cabin the bike is turned to face the doors, like him: seen from the front, in his second place */}
                            {data.look === "cyclist" && lifeState === "in-car" ? (
                                <BikeFront data-v={((id || 0) >>> 0) % 5}>
                                    <b />
                                    <s />
                                </BikeFront>
                            ) : null}
                            {data.look === "cyclist" && mood !== "lifted" && bikeCarried ? (
                                <Bike
                                    data-v={((id || 0) >>> 0) % 5}
                                    data-left={facesLeft ? "" : undefined}
                                    data-carry={lifeState === "stairs" || lifeState === "give-up" ? "" : undefined}
                                >
                                    <b />
                                    <s />
                                </Bike>
                            ) : null}
                            {data.pet && mood !== "lifted" ? (
                                <CatPet data-v={catCoat()} data-arms={data.pet === "catarms" ? "" : undefined} data-left={facesLeft ? "" : undefined}>
                                    <img src={catImg(catCoat())} alt="" draggable={false} />
                                </CatPet>
                            ) : null}
                            {data.hand !== undefined && lifeState === "wait-for-car" && !data.errand && mood !== "lifted" ? (
                                <HandArm data-to={(data.hand === 0) === ((side || "left") === "left") ? "left" : "right"} />
                            ) : null}
                            {egg ? <EggLook part="body" who={egg} talking={data.talking && !paused} mirrored={eggMirrored(egg, lifeState !== "in-car", facesLeft)} /> : phoneNow ? <PhoneHeld left={side === "right"} /> : null}
                                </>
                            }
                        >
                            <Attrs part="head" k={attrKey({ kind: data.kind, vip: data.vip, look: data.look, late: data.late })} bow={bowStyle} />
                            <HeadWear bow={bowStyle}>
                                {hatsOf(data, data.id, color)}
                                {egg ? null : <WinterWear part="head" id={data.id} kind={data.kind} look={data.look} bags={data.bags} bow={bowStyle} color={color} />}
                                <Carry part="head" id={data.id} plain={plain} side={thingsSide} bow={bowStyle} />
                            </HeadWear>
                            {/* looking at the phone, the head is bowed: the headphones and notes turn with it, the same angle as the face below */}
                            {data.look === "music" ? <Headphones style={phoneNow ? ({ transform: `rotate(${side === "right" ? -24 : 24}deg)`, transformOrigin: "6px 13px" } as React.CSSProperties) : undefined} /> : null}
                            {data.look === "music" ? (
                                <MusicNotes style={phoneNow ? { transform: `rotate(${side === "right" ? -24 : 24}deg)`, transformOrigin: "6px 12px" } : undefined}>
                                    <span>♪</span>
                                    <span>♫</span>
                                </MusicNotes>
                            ) : null}
                            {egg ? <EggLook part="head" who={egg} talking={data.talking && !paused} mirrored={eggMirrored(egg, lifeState !== "in-car", facesLeft)} /> : phoneNow ? (
                                    <>
                                    {/* the head is bowed towards the phone, which is held in front of the chest at about 45 degrees */}
                                    <span style={{ display: "inline-block", transform: `rotate(${side === "right" ? -24 : 24}deg)`, transformOrigin: "50% 100%" }}>{FACES.phone}</span>
                                </>
                            ) : (
                                pursed && (mood === "calm" || !mood) ? "😗" : FACES[mood || "calm"] || FACES.calm
                            )}
                        </StickManHead>
                        {data.look === "night" ? <ThermosHolder><Thermos /></ThermosHolder> : null}
                    </StickManStyled>
                </div>
            </Walk>
            </MoodBody>
            {/* the bike he walks (and the one he let go of when lifted: it stays standing where he stood) is drawn outside MoodBody and Walk:
                it glides along with him, it does not bob with his steps or sway with his moods; its wheels turn while he walks it over a floor */}
            {data.look === "cyclist" && lifeState !== "in-car" && (mood === "lifted" || !bikeCarried) ? (
                <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 35, transform: `scale(${PERSON_SCALE})`, transformOrigin: "bottom center", pointerEvents: "none" }}>
                    <div style={{ position: "absolute", left: 0, top: 0, width: 10, height: 35 }}>
                        <Bike data-v={((id || 0) >>> 0) % 5} data-left={facesLeft ? "" : undefined} data-roll={rolling && mood !== "lifted" ? "" : undefined} style={{ left: -17 }}>
                            <b />
                            <s />
                        </Bike>
                    </div>
                </div>
            ) : null}
            <Above style={{ marginBottom: mood === "lifted" ? 25 : 4 }}>
            {patience !== undefined && !egg ? (
                <PatienceBox>
                    <PatienceBar
                        nearEnd={patience < 0.25}
                        style={{
                            width: `${Math.max(patience, 0.05) * 100}%`,
                            background:
                                patience > 0.5
                                    ? "#5cc47a"
                                    : patience > 0.25
                                    ? "#e6b035"
                                    : "#e5533d"
                        }}
                    />
                    {cheers ? (
                        <Cheers style={{ color: cheerReady ? "#ff6fa5" : "#a07a8a" }}>
                            {cheers}
                        </Cheers>
                    ) : null}
                </PatienceBox>
            ) : null}
            {/* in a cabin these are drawn by the cabin, in front of the doors */}
            {lifeState === "in-car" ? null : (
                <>
                {mood && EXTRAS[mood] ? <MoodBubble>{EXTRAS[mood]}</MoodBubble> : null}
                {talk ? <Say long={t(talk).length > 12} data-say={sayId} style={sayEdge(sayId)}>{t(talk)}</Say> : null}

                </>
            )}
            </Above>
        </Container>
    );
};

const sameProps = (a: StickManProps, b: StickManProps) =>
    a.index === b.index &&
    (Object.keys(a.data) as (keyof StickManProps["data"])[]).every(
        k => a.data[k] === b.data[k]
    ) &&
    Object.keys(a.data).length === Object.keys(b.data).length;

export default React.memo(StickMan, sameProps);
