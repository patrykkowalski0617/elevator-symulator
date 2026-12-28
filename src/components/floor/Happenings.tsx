import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { sceneAfter, sceneCancel, Puddle } from "./scenes";
import { Gear, Say, STAIR_X, StickManHead, StickManStyled, stairW } from "../stickman/StickManStyled";
import { Attrs } from "../stickman/Attrs";
import { sayEdge, sayZ, setSayOwner, stampSay } from "../stickman/sayOrder";
import { hasSample, playAt, stopSound } from "../../game/sound";
import { catCoat } from "../../game/curiosities";
import { CAT_COATS, catImg } from "../stickman/NewLooks";
import { BUILDING } from "../../layers";
import { bucketArt, svgBox } from "../../style_mixin/art";
import { floorColor } from "../../palette";
import { t } from "../../i18n";

// THE NEW SCENES OF A LOBBY (SCENES_PLAN.md): the neighbor who drills behind the wall, the leak from the flat above, the lost cat.
// The simulation does what counts (the line that loses patience, the plumber who rides, the cat that comes home: engine.ts and curiosities.ts);
// this only shows it. The game (useHeartbeat) or the catalog sends the event, the lobby that is meant plays it.
// What stays behind stays for the rest of the run: the hole of the drill, the stain on the ceiling, the "LOST CAT" note until the cat is home.

export const HAPPENING_EVENT = "lift-happening";
export type HappeningId = "drill" | "drillstop" | "leak" | "bucket" | "leakfix" | "catrun" | "catsearch" | "cathome";
export interface Happening {
    id: HappeningId;
    floor: number;
    side: "left" | "right";
    demo?: boolean; // the small building of the catalog
}
export const happen = (h: Happening) => window.dispatchEvent(new CustomEvent(HAPPENING_EVENT, { detail: h }));

/** seconds: the drill lasts as long as the simulation's (curiosities.ts DRILL_MS), the lady's search, the run of the cat */
export const DRILL_S = 15;
export const SEARCH_S = 13;
export const CAT_RUN_S = 3.4;

// what stays behind, per lobby (module level: the floors come and go, the marks stay until a new run, resetHappenings)
interface Marks {
    hole?: number; // the shape of the hole in the wall (0-2)
    stain?: number; // the shape of the stain on the ceiling (0-6)
    note?: boolean; // the lady's "LOST CAT" note
}
const marks = new Map<string, Marks>();
const markOf = (floor: number, side: string, demo: boolean): Marks => {
    const k = (demo ? "d" : "g") + floor + side;
    let m = marks.get(k);
    if (!m) {
        m = {};
        marks.set(k, m);
    }
    return m;
};
/** a new run: bare walls and ceilings again */
export const resetHappenings = () => marks.clear();

// the words (plain words, no digits: the voice reads them)
export const WALL_LINES = ["Bzzzzz!", "Just one more hole!", "Nearly done!", "Where is that stud...", "One more shelf!"];
export const CALLS = ["Kitty, kitty...", "Psst psst psst!", "Where are you, sweetie?", "Has anyone seen my cat?"];
export const HOME_LINES = ["My kitty! You are home!", "There you are, sweetie!", "Oh, thank you! My baby!"];
function pickOf<T>(list: T[]): T {
    return list[Math.floor(Math.random() * list.length)];
}

// the ids of the bubbles that are not people (sayOrder): the wall of each lobby, the lady of each lobby
const wallId = (floor: number, side: string) => -5000 - floor * 2 - (side === "right" ? 1 : 0);
const ladyId = (floor: number, side: string) => -6000 - floor * 2 - (side === "right" ? 1 : 0);
const LADY_COLOR = "#8e6fa8"; // her clothes, and the edge of her bubbles

const shake = keyframes`
    0% { transform: translate(0, 0); }
    25% { transform: translate(-1px, 0.5px); }
    50% { transform: translate(1px, -0.5px); }
    75% { transform: translate(-0.5px, -0.5px); }
    100% { transform: translate(0.5px, 0.5px); }
`;
const dust = keyframes`
    0% { transform: translateY(0); opacity: 0.9; }
    100% { transform: translateY(22px); opacity: 0; }
`;
const poke = keyframes`
    0% { transform: scale(0) rotate(0deg); }
    30% { transform: scale(1) rotate(180deg); }
    80% { transform: scale(1) rotate(720deg); }
    100% { transform: scale(0) rotate(900deg); }
`;
const fall = keyframes`
    0% { transform: translateY(0); opacity: 0; }
    10% { opacity: 1; }
    90% { opacity: 1; }
    100% { transform: translateY(var(--drop, 60px)); opacity: 0; }
`;
const grow = keyframes`
    from { transform: scaleX(0.25) scaleY(0.6); }
    to { transform: scaleX(1) scaleY(1); }
`;
const dry = keyframes`
    from { opacity: 1; }
    to { opacity: 0; }
`;
const dash = keyframes`
    0% { transform: translateX(var(--a)) scaleX(var(--face, 1)); opacity: 0; }
    8% { opacity: 1; }
    88% { opacity: 1; }
    100% { transform: translateX(var(--b)) scaleX(var(--face, 1)); opacity: 0; }
`;
const stroll = keyframes`
    0% { transform: translateX(var(--a)); opacity: 0; }
    6% { opacity: 1; }
    25% { transform: translateX(var(--b)); }
    78% { transform: translateX(var(--b)); }
    96% { opacity: 1; }
    100% { transform: translateX(var(--a)); opacity: 0; }
`;
const pin = keyframes`
    0% { transform: scale(0.2) rotate(-20deg); opacity: 0; }
    100% { transform: scale(1) rotate(-4deg); opacity: 1; }
`;
const heart = keyframes`
    0% { transform: translateY(0) scale(0.4); opacity: 0; }
    20% { transform: translateY(-4px) scale(1.1); opacity: 1; }
    100% { transform: translateY(-22px) scale(0.9); opacity: 0; }
`;

/** the patch of wall that shakes while the neighbor drills */
const DrillWall = styled.div`
    position: absolute;
    bottom: 24px;
    width: 18px;
    height: 26px;
    margin-left: -9px;
    z-index: ${BUILDING.wall};
    pointer-events: none;
    /* cracks in the plaster, a little darker than the wall */
    background: linear-gradient(115deg, transparent 45%, rgba(0, 0, 0, 0.22) 46%, transparent 49%), linear-gradient(60deg, transparent 58%, rgba(0, 0, 0, 0.18) 59%, transparent 62%);
    border-radius: 3px;
    &[data-on] {
        animation: ${shake} 0.07s linear infinite alternate;
    }
    /* the dust that falls while it shakes */
    & > i {
        position: absolute;
        top: 12px;
        width: 2px;
        height: 2px;
        border-radius: 50%;
        background: rgba(235, 225, 205, 0.9);
        opacity: 0;
    }
    &[data-on] > i {
        animation: ${dust} 0.9s linear infinite;
    }
    & > i:nth-of-type(2) {
        left: 7px;
        animation-delay: 0.3s !important;
    }
    & > i:nth-of-type(3) {
        left: 13px;
        animation-delay: 0.6s !important;
    }
    /* the tip of the bit that pokes through, once */
    & > b {
        position: absolute;
        left: 6px;
        top: 9px;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: conic-gradient(#d7d9de 0 25%, #7d8088 0 50%, #d7d9de 0 75%, #7d8088 0);
        animation: ${poke} 1.2s ease-in-out both;
    }
`;
/** what the drill leaves: a hole (data-v 0 one, 1 two, 2 one with a crack) */
const WallHole = styled.div`
    position: absolute;
    bottom: 32px;
    width: 3px;
    height: 3px;
    margin-left: -1.5px;
    border-radius: 50%;
    background: #1c1a18;
    box-shadow: 0 0 0 1px rgba(240, 230, 210, 0.35);
    pointer-events: none;
    z-index: ${BUILDING.wallMark};
    &[data-v="1"] {
        box-shadow: 0 0 0 1px rgba(240, 230, 210, 0.35), 6px 1px 0 0 #1c1a18;
    }
    &[data-v="2"]::after {
        content: "";
        position: absolute;
        left: 2px;
        top: 2px;
        width: 6px;
        height: 1px;
        background: rgba(0, 0, 0, 0.3);
        transform: rotate(35deg);
        transform-origin: 0 0;
    }
`;
const Bubble = styled.div`
    position: absolute;
    bottom: 44px;
    transform: translateX(-50%);
    /* the bubble inside is one box, also when its words take two lines */
    display: flex;
    pointer-events: none;
`;
/** a bubble of a scene, for somebody who is not a guest of the queue. It is in the system of the bubbles like all the others (sayOrder.ts): the last to
 * speak is in front, the bubbles make way for one another, the edge has the color of the owner. Ask stampSay for the words first */
const SceneSay: React.FC<{ id: number; left: number; text: string }> = ({ id, left, text }) => (
    <Bubble style={{ left, zIndex: sayZ(id) || BUILDING.speech }}>
        <Say long data-say={id} style={sayEdge(id)}>
            {t(text)}
        </Say>
    </Bubble>
);
/** the stain on the ceiling (seven shapes, data-v), dark while it is wet (data-wet) */
const Stain = styled.div`
    position: absolute;
    top: 0;
    width: 22px;
    height: 6px;
    margin-left: -11px;
    border-radius: 0 0 50% 50%;
    background: rgba(122, 92, 44, 0.26);
    pointer-events: none;
    z-index: ${BUILDING.wallMark};
    transition: background 4s;
    &[data-wet] {
        background: rgba(98, 74, 36, 0.45);
    }
    &[data-v="1"] { width: 14px; height: 8px; margin-left: -7px; border-radius: 0 0 50% 40%; }
    &[data-v="2"] { width: 30px; height: 4px; margin-left: -15px; }
    &[data-v="3"] { width: 18px; height: 6px; box-shadow: 13px 0 0 -1px rgba(122, 92, 44, 0.2); }
    &[data-v="4"] { width: 10px; height: 10px; margin-left: -5px; border-radius: 0 0 50% 50%; }
    &[data-v="5"] { width: 26px; height: 7px; margin-left: -13px; border-radius: 0 0 60% 30%; box-shadow: -6px 1px 0 -2px rgba(122, 92, 44, 0.2); }
    &[data-v="6"] { width: 20px; height: 5px; margin-left: -10px; border-radius: 0 0 30% 70%; transform: skewX(-20deg); }
`;
/** three drops falling from the stain, one after another */
const Drips = styled.div`
    position: absolute;
    top: 5px;
    width: 0;
    height: 0;
    pointer-events: none;
    z-index: ${BUILDING.inFront};
    & > i {
        position: absolute;
        left: -1px;
        width: 2px;
        height: 3px;
        border-radius: 50% 50% 50% 50% / 30% 30% 70% 70%;
        background: rgba(111, 182, 232, 0.9);
        animation: ${fall} 1.1s ease-in infinite;
        opacity: 0;
    }
    & > i:nth-of-type(2) {
        animation-delay: 0.45s;
    }
    & > i:nth-of-type(3) {
        animation-delay: 0.8s;
    }
`;
/** the puddle grows under the drops (it holds one of the seven shapes of the wet floor, data-v of Puddle), and dries when it is fixed */
const Pool = styled.div`
    position: absolute;
    bottom: 0;
    width: 0;
    height: 6px;
    pointer-events: none;
    transform-origin: 50% 100%;
    animation: ${grow} 24s ease-out both;
    &[data-dry] {
        animation: ${dry} 6s ease-in both;
    }
`;
/** the plumber's bucket under the drops */
export const Bucket = styled.div`
    position: absolute;
    bottom: 0;
    ${svgBox(-0.5, -0.4, 9, 8.8, bucketArt(0, 0, "#6fb6e8", false))}
    margin-left: -4.5px;
    pointer-events: none;
    z-index: ${BUILDING.staff};
`;
/** the cat that runs through the lobby (the same coat as the one that comes home, data-v): the OpenMoji cat on its four legs, stretched a little, as in a run */
const RunCat = styled.div`
    position: absolute;
    bottom: -2px;
    left: 0;
    width: 34px;
    height: 30px;
    z-index: ${BUILDING.visitors};
    cursor: pointer;
    pointer-events: auto;
    animation: ${dash} ${CAT_RUN_S}s linear both;
    img {
        display: block;
        width: 100%;
        height: 100%;
        /* the OpenMoji cat looks to the left: turned round here, so that the run (scaleX by --face) has the head in front */
        transform: scaleX(-1.12);
        pointer-events: none;
    }
    ${CAT_COATS}
`;
/** the cat lady walks in from the far end, pins her note, walks back */
const Lady = styled.div`
    position: absolute;
    bottom: 0;
    left: 0;
    z-index: ${BUILDING.visitors};
    pointer-events: none;
    animation: ${stroll} ${SEARCH_S}s ease-in-out both;
    & > div {
        position: relative;
    }
`;
/** "LOST CAT": a sheet with a cat on it, pinned to the wall */
export const Note = styled.div`
    position: absolute;
    bottom: 30px;
    width: 12px;
    height: 14px;
    margin-left: -6px;
    background: #fbf7ea;
    box-shadow: 0 1px 1px rgba(0, 0, 0, 0.35);
    font-size: 3px;
    line-height: 3px;
    font-weight: 800;
    color: #c62828;
    text-align: center;
    pointer-events: auto;
    z-index: ${BUILDING.wall};
    transform: rotate(-4deg);
    animation: ${pin} 0.5s ease-out backwards; /* (it ends as it hangs, so nothing of it is left running behind the people) */
    /* the red pin, and the drawing of a cat under the words */
    &::before {
        content: "";
        position: absolute;
        left: 5px;
        top: -1px;
        width: 2px;
        height: 2px;
        border-radius: 50%;
        background: #d32f2f;
    }
    &::after {
        content: "";
        position: absolute;
        left: 3px;
        top: 8px;
        width: 6px;
        height: 4px;
        border-radius: 3px 3px 1px 1px;
        background: #555;
        box-shadow: 1px -2px 0 -1px #555, 4px -2px 0 -1px #555;
    }
`;
const Heart = styled.div`
    position: absolute;
    bottom: 34px;
    margin-left: -5px;
    font-size: 10px;
    line-height: 10px;
    pointer-events: none;
    z-index: ${BUILDING.symbol};
    animation: ${heart} 2.2s ease-out both;
`;

interface DrillState {
    key: number;
    on: boolean;
    bit: boolean;
    say?: string;
}
interface LeakState {
    key: number;
    puddle: number; // shape of the puddle
    phase: "drip" | "bucket" | "fixed";
    bucket: boolean;
}
interface CatState {
    key: number;
    kind: "run" | "search";
    say?: string;
    note?: boolean;
}

/** the middle of the bare wall of a lobby, where the neighbour drills: between the two windows, or the middle of the widest bare stretch
 *  (`windows`: their left edges in % of the lobby, as Floor.tsx winAt; `winW`: a window in px). The stairs of the left lobby are no wall */
export const wallMid = (width: number, side: "left" | "right", windows: number[], winW: number): number => {
    const lo = side === "left" ? STAIR_X + stairW() + 10 : 4;
    const hi = width - 4;
    const panes = windows.map(at => [(at / 100) * width - 4, (at / 100) * width + winW + 4]).sort((a, b) => a[0] - b[0]);
    if (panes.length >= 2) {
        return Math.round((panes[0][1] + panes[1][0]) / 2);
    }
    const spans: number[][] = [];
    let x = lo;
    panes.forEach(([a, b]) => {
        spans.push([x, Math.min(a, hi)]);
        x = Math.max(x, b);
    });
    spans.push([x, hi]);
    const best = spans.reduce((s, t) => (t[1] - t[0] > s[1] - s[0] ? t : s), spans[0]);
    return Math.round((best[0] + best[1]) / 2);
};

/** the picture of a sound of these scenes in the sounds tab of the catalog: the very pieces the lobby draws (SoundsPanel.tsx), on a patch of wall */
// the tile of the sounds tab: a piece of the yellow wall of the ground floor, held still (the drops are drawn where they are in mid-fall)
const ART_WALL = floorColor({ numberOfFloors: 2, floorNumber: 0 });
const STILL_DROP = (y: number): React.CSSProperties => ({ animation: "none", opacity: 1, width: 3, height: 5, transform: `translateY(${y}px)` });
export const HappeningArt: React.FC<{ kind: "drill" | "drip" }> = ({ kind }) => (
    <span style={{ position: "relative", display: "inline-block", width: 44, height: 44, borderRadius: 4, background: ART_WALL, overflow: "hidden" }}>
        {kind === "drip" ? (
            <>
                <Stain data-v={2} data-wet="" style={{ left: 22 }} />
                <Drips style={{ left: 22 }}>
                    <i style={STILL_DROP(3)} />
                    <i style={STILL_DROP(13)} />
                    <i style={STILL_DROP(23)} />
                </Drips>
                <Bucket style={{ left: 22 }} />
            </>
        ) : (
            <>
                <DrillWall data-on={kind === "drill" ? "" : undefined} style={{ left: 22, bottom: 9, cursor: "inherit", pointerEvents: "none" }}>
                    <i />
                    <i />
                    <i />
                </DrillWall>
                <WallHole data-v={0} style={{ left: 23, bottom: 17 }} />
            </>
        )}
    </span>
);

/** the new scenes of one lobby; `width`: the lobby in px (the far end of it is where they happen) */
export const Happenings: React.FC<{ floor: number; side: "left" | "right"; width: number; demo?: boolean; windows?: number[]; winW?: number }> = ({
    floor,
    side,
    width,
    demo = false,
    windows = [],
    winW = 26
}) => {
    const [drill, setDrill] = useState<DrillState | null>(null);
    const [leak, setLeak] = useState<LeakState | null>(null);
    const [cat, setCat] = useState<CatState | null>(null);
    const [home, setHome] = useState<{ key: number; at: number; say: string } | null>(null);
    const [, redraw] = useState(0);
    const timers = useRef<{ [k: string]: ReturnType<typeof sceneAfter>[] }>({});
    const after = (group: string, fn: () => void, s: number) => {
        (timers.current[group] = timers.current[group] || []).push(sceneAfter(fn, s, demo));
    };
    const cancel = (group: string) => {
        (timers.current[group] || []).forEach(sceneCancel);
        timers.current[group] = [];
    };
    // the far end of the lobby: by the stairs on the left, by the outer wall on the right
    const far = side === "left" ? STAIR_X + stairW() + 14 : Math.max(30, width - 16);
    const near = side === "left" ? width - 6 : 6; // by the shafts
    const mid = Math.round(width * (side === "left" ? 0.52 : 0.34)); // between the windows (Floor.tsx winAt)
    const m = markOf(floor, side, demo);
    const wall = wallMid(width, side, windows, winW); // the drill: in the middle of the wall, never on a window

    const stopDrill = () => {
        cancel("drill");
        setDrill(null);
    };

    useEffect(() => {
        const onEvent = (e: Event) => {
            const h = (e as CustomEvent).detail as Happening;
            if (!h || !!h.demo !== demo || h.floor !== floor) {
                return;
            }
            if (h.id === "cathome") {
                // the cat is home: the note comes down, wherever it was pinned on this floor, and a heart goes up by the shafts
                if (m.note) {
                    m.note = false;
                    redraw(n => n + 1);
                }
                if (h.side === side) {
                    setHome({ key: Date.now(), at: near + (side === "left" ? -18 : 18), say: pickOf(HOME_LINES) });
                    cancel("home");
                    after("home", () => setHome(null), 3.5);
                }
                return;
            }
            if (h.side !== side) {
                return;
            }
            if (h.id === "drill") {
                cancel("drill");
                const bursts = 2 + Math.floor(Math.random() * 3);
                const slot = DRILL_S / bursts;
                const len = Math.min(2.6, slot - 1.2);
                setDrill({ key: Date.now(), on: false, bit: false });
                for (let i = 0; i < bursts; i++) {
                    const at = i * slot + 0.2;
                    after("drill", () => {
                        setDrill(d => (d ? { ...d, on: true, say: undefined } : d));
                        playAt("drill", side);
                    }, at);
                    if (hasSample("drill")) {
                        // the recording is long: it plays once a burst and is cut (with a short fade) when the burst ends
                        after("drill", () => stopSound("drill", 0.25), at + len);
                    } else if (len > 1.4) {
                        after("drill", () => playAt("drill", side), at + len * 0.55);
                    }
                    if (i === 0) {
                        // the bit comes through the wall once; then a hole is left there for the rest of the run
                        after("drill", () => setDrill(d => (d ? { ...d, bit: true } : d)), at + Math.max(0.2, len - 1.2));
                        after("drill", () => {
                            m.hole = Math.floor(Math.random() * 3);
                            setDrill(d => (d ? { ...d, bit: false } : d));
                        }, at + len);
                    }
                    after("drill", () => setDrill(d => (d ? { ...d, on: false, say: i < bursts - 1 || Math.random() < 0.5 ? pickOf(WALL_LINES) : undefined } : d)), at + len);
                    after("drill", () => setDrill(d => (d ? { ...d, say: undefined } : d)), at + len + Math.min(2, slot - len - 0.1));
                }
                after("drill", () => setDrill(null), DRILL_S + 0.3);
            } else if (h.id === "drillstop") {
                stopDrill();
            } else if (h.id === "leak") {
                cancel("leak");
                m.stain = Math.floor(Math.random() * 7);
                setLeak({ key: Date.now(), puddle: Math.floor(Math.random() * 7), phase: "drip", bucket: false });
                const plink = () => {
                    playAt("drip", side);
                    after("leak", plink, 2.2 + Math.random() * 1.6);
                };
                after("leak", plink, 1);
            } else if (h.id === "bucket") {
                setLeak(l => (l ? { ...l, phase: "bucket", bucket: true } : l));
            } else if (h.id === "leakfix") {
                // fixed upstairs: no more drops; he picks up his bucket, and the floor dries
                cancel("leak");
                setLeak(l => (l ? { ...l, phase: "fixed" } : l));
                after("leak", () => setLeak(l => (l ? { ...l, bucket: false } : l)), 2.5);
                after("leak", () => setLeak(null), 8.5);
            } else if (h.id === "catrun") {
                cancel("cat");
                setCat({ key: Date.now(), kind: "run" });
                playAt("catangry", side); // it shot out of the car: hissing
                after("cat", () => setCat(null), CAT_RUN_S + 0.2);
            } else if (h.id === "catsearch") {
                cancel("cat");
                setCat({ key: Date.now(), kind: "search" });
                after("cat", () => setCat(c => (c ? { ...c, say: pickOf(CALLS) } : c)), SEARCH_S * 0.25);
                after("cat", () => setCat(c => (c ? { ...c, say: undefined } : c)), SEARCH_S * 0.25 + 2.2);
                after("cat", () => {
                    m.note = true;
                    setCat(c => (c ? { ...c, note: true, say: pickOf(CALLS) } : c));
                }, SEARCH_S * 0.5);
                after("cat", () => setCat(c => (c ? { ...c, say: undefined } : c)), SEARCH_S * 0.5 + 2.2);
                after("cat", () => setCat(null), SEARCH_S + 0.2);
            }
        };
        window.addEventListener(HAPPENING_EVENT, onEvent);
        return () => window.removeEventListener(HAPPENING_EVENT, onEvent);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [floor, side, demo, width]);
    useEffect(
        () => () => {
            Object.keys(timers.current).forEach(cancel);
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        []
    );

    const zone = `floor${floor}`;
    const wallSay = drill && drill.say ? stampSay(wallId(floor, side), drill.say, false, { mood: "drilled", side }, zone) : stampSay(wallId(floor, side), undefined);
    const ladySay = cat && cat.say ? stampSay(ladyId(floor, side), cat.say, false, { mood: "catspot", kind: "elder", side }, zone) : home ? stampSay(ladyId(floor, side), home.say, false, { mood: "aww", kind: "elder", side }, zone) : stampSay(ladyId(floor, side), undefined);
    if (ladySay) {
        setSayOwner(ladyId(floor, side), LADY_COLOR);
    }
    const meow = () => playAt("meow", side, true);
    return (
        <>
            {m.hole !== undefined ? <WallHole data-v={m.hole} style={{ left: wall + 1 }} /> : null}
            {m.stain !== undefined || leak ? <Stain data-v={m.stain || 0} data-wet={leak && leak.phase !== "fixed" ? "" : undefined} style={{ left: far }} /> : null}
            {drill ? (
                <DrillWall key={drill.key} data-on={drill.on ? "" : undefined} style={{ left: wall }}>
                    <i />
                    <i />
                    <i />
                    {drill.bit ? <b /> : null}
                </DrillWall>
            ) : null}
            {wallSay ? (
                <SceneSay id={wallId(floor, side)} left={wall} text={wallSay} />
            ) : null}
            {leak ? (
                <>
                    {leak.phase !== "fixed" ? (
                        <Drips style={{ left: far, ["--drop" as any]: leak.bucket ? "calc(var(--fh, 93px) - 18px)" : "calc(var(--fh, 93px) - 10px)" } as React.CSSProperties}>
                            <i />
                            <i />
                            <i />
                        </Drips>
                    ) : null}
                    <Pool key={leak.key + (leak.phase === "fixed" ? "d" : "")} data-dry={leak.phase === "fixed" ? "" : undefined} style={{ left: far }}>
                        <Puddle data-v={leak.puddle} />
                    </Pool>
                    {leak.bucket ? <Bucket style={{ left: far }} title={t("The plumber's bucket")} /> : null}
                </>
            ) : null}
            {m.note ? (
                <Note style={{ left: mid }} title={t("LOST CAT")}>
                    {t("LOST CAT")}
                </Note>
            ) : null}
            {cat && cat.kind === "run" ? (
                <RunCat
                    key={cat.key}
                    data-v={catCoat()}
                    title={t("A cat!")}
                    onClick={meow}
                    style={{ ["--a" as any]: near + "px", ["--b" as any]: far - 10 + "px", ["--face" as any]: side === "left" ? -1 : 1 } as React.CSSProperties}
                >
                    <img src={catImg(catCoat())} alt="" draggable={false} />
                </RunCat>
            ) : null}
            {cat && cat.kind === "search" ? (
                <Lady key={cat.key} style={{ ["--a" as any]: far - 6 + "px", ["--b" as any]: mid - 14 + "px" } as React.CSSProperties} title={t("The cat lady")}>
                    {/* the regular of the building (an elder: the cap, the glasses, the walking stick), worried */}
                    <div style={{ width: 10, height: 35 }}>
                        <Gear kind="elder" />
                        <StickManStyled color={LADY_COLOR}>
                            <StickManHead>
                                <Attrs k="elder" />
                                {cat.say ? "😟" : "😕"}
                            </StickManHead>
                        </StickManStyled>
                    </div>
                </Lady>
            ) : null}
            {ladySay && cat ? (
                <SceneSay id={ladyId(floor, side)} left={mid - 8} text={ladySay} />
            ) : null}
            {home ? (
                <>
                    <Heart key={home.key} style={{ left: home.at }}>
                        ❤
                    </Heart>
                    {ladySay ? (
                        <SceneSay id={ladyId(floor, side)} left={home.at} text={ladySay} />
                    ) : null}
                </>
            ) : null}
        </>
    );
};
