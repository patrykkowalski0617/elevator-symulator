import React, { useEffect, useRef, useState } from "react";
import { PIECES } from "../../game/muzak";
import { SOUNDS, getPiece, getVolume, hasSample, isHeard, isMuted, loadSamples, onSoundChange, play, preview, soundLength, stopSounds, setMusic, setMuted, setPiece, setVolume } from "../../game/sound";
import { Small, Veil } from "./GameStyled";
import { Btn, LampRow, SliderField, Tile } from "../ui";
import { BoltIcon, BookIcon, CartIcon, CoinIcon, LockIcon, MoonIcon, PauseIcon, PlayIcon, SpeakerIcon, StarIcon, SunIcon } from "./icons";
import { DoorIcon } from "./DoorIcon";
import { HappeningArt } from "../floor/Happenings";
import { Plant } from "../floor/scenes";
import { floorColor } from "../../palette";
import { Bike, CatPet, catImg } from "../stickman/NewLooks";
import { SkyWindow } from "../floor/FloorStyled";
import { Portrait, StillStyle } from "./CatalogPortrait";
import { FACES } from "../stickman/StickMan";
import { VoiceDemo } from "./VoiceDemo";
import { SP, T, FS } from "./theme";

// The sounds tab of the catalog, for everybody: the volume, the elevator music to choose from, every sound of the game as a tile to press,
// and the babble of the people.

const SOUND_NAMES: { [id: string]: string } = {
    sneeze: "Sneeze",
    scream: "Scream (power cut)",
    gas: "Cheeky one",
    laugh: "Child laughing",
    bark: "Dog bark",
    yawn: "Yawn",
    whistle: "Whistling",
    greet: "Concierge: hello",
    bulb: "Lamp burns out",
    plant: "Watering",
    plug: "Plug in",
    charge: "Charging",
    bird: "Bird",
    flock: "Flock of birds",
    bat: "Bat",
    jump: "Jump and dizzy landing",
    windowOpen: "Window opens",
    windowClose: "Window closes",
    repair: "Repair",
    drill: "Drill behind the wall",
    drip: "Leak: drops",
    meow: "Cat: meow",
    catangry: "Cat: angry, running",
    purr: "Cat: purring in the arms",
    bell: "Bicycle bell",
    freewheel: "Bike walked: freewheel",
    snore: "Sleepwalker snoring"
};
const ICON: { [id: string]: string } = {
    ding: "🔔", doorOpen: "🚪", alarm: "🚨", powerCut: "🔌", powerOn: "💡",
    send: "⬆️", deny: "⛔", satLow: "😠", satBack: "😌", cheer: "😊", lift: "☝️", drop: "👇", engineer: "🧰", toggle: "🔀",
    coin: "💵", buy: "🛒", good: "✅", bad: "❌", surge: "💬", face: "🙂",
    sneeze: "🤧", scream: "😱", gas: "💨", laugh: "😄", bark: "🐕", yawn: "🥱", whistle: "😗", greet: "👋",
    repair: "🔨", newItem: "🆕", afford: "💵", grow: "🏗️", start: "▶️", pause: "⏸️", shopOpen: "🏪", shopClose: "🏪", pickOk: "👍", tap: "👆",
    jump: "🤸", dizzy: "😵", plug: "🔌", charge: "🔋",
    windowOpen: "🪟", bulb: "💡", plant: "🪴", balloon: "🎈", balloonPop: "💢", planeAway: "✈️", ufoAway: "🛸", ufo: "🛸", bird: "🐦", flock: "🕊️", bat: "🦇", dawn: "🌅", dusk: "🌇"
};
// The picture of each sound: the figure that makes it in the building (the same drawings as the People tab of the catalog), the doors, the coin,
// the star of the "send" button, the faces of the game, or a plain emoji where nothing in the game is more telling. All emoji are old ones
// (newer ones are empty boxes on some systems).
// the sash window of the building itself (the one that opens in the lobbies), shown a little bigger
const BuildingWindow: React.FC = () => (
    <SkyWindow at={50} data-open="" style={{ display: "block", position: "relative", left: "auto", bottom: "auto", marginLeft: 0, width: 38, height: 46 }} />
);
// the express car as it looks in the building: the doors of a floor it serves (a red lamp over them) and of a floor it skips (a dark hatch)
const ExpressPair: React.FC = () => (
    <span style={{ display: "inline-flex", gap: 8, alignItems: "flex-end" }}>
        <span style={{ position: "relative", display: "inline-block" }}>
            <i style={{ position: "absolute", left: "50%", top: -8, width: 5, height: 4, marginLeft: -2, borderRadius: 2, background: "#ff3b30", boxShadow: "0 0 5px 1px #ff3b30" }} />
            <DoorIcon size={40} />
        </span>
        <span style={{ position: "relative", display: "inline-block" }}>
            <DoorIcon size={40} />
            <i style={{ position: "absolute", left: 2, right: 2, top: 0, bottom: 0, background: "repeating-linear-gradient(135deg, rgba(0,0,0,0.55) 0 3px, rgba(0,0,0,0.2) 3px 6px)" }} />
        </span>
    </span>
);
// the doors of a car that is out of service: the yellow and black stripes of the building (OutOfService in CarStyled)
const BrokenDoors: React.FC = () => (
    <span style={{ position: "relative", display: "inline-block" }}>
        <DoorIcon size={44} />
        <i style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, background: "repeating-linear-gradient(45deg, rgba(240, 190, 40, 0.85) 0 6px, rgba(30, 30, 30, 0.9) 6px 12px)" }} />
    </span>
);
// the lost cat as the building draws it (CatPet: the standing OpenMoji cat; stretched a little when it runs)
const CatArt: React.FC<{ coat: number; run?: boolean }> = ({ coat, run }) => (
    <span style={{ position: "relative", display: "inline-block", width: 40, height: 40 }}>
        <CatPet data-v={coat} style={{ left: 0, top: 0, width: 40, height: 40, animation: run ? "none" : undefined, transform: run ? "scaleX(1.15)" : undefined }}>
            <img src={catImg(coat)} alt="" draggable={false} />
        </CatPet>
    </span>
);
// the wall of the ground floor (the lobby the drill, the leak and the watering are shown in)
const GROUND_WALL = floorColor({ numberOfFloors: 2, floorNumber: 0 });
// the gardener's watering as the building shows it: a plant of the lobbies (Plant, model 0) with his green can tilted over it and the water
// running from the spout onto the leaves, held still, twice the size of the building
const WateringArt: React.FC = () => (
    <span style={{ position: "relative", display: "inline-block", width: 44, height: 44, borderRadius: 4, background: GROUND_WALL, overflow: "hidden" }}>
        <span style={{ position: "absolute", left: 0, top: 0, width: 29, height: 29, transform: "scale(1.5)", transformOrigin: "0 0" }}>
            {/* (zIndex auto: the stream of water is drawn over the leaves) */}
            <Plant model={0} watered={0} style={{ left: 20, zIndex: "auto" }} />
            <span style={{ position: "absolute", left: 1, top: 3, width: 12, height: 8, transform: "rotate(28deg)", transformOrigin: "30% 80%" }}>
                <i style={{ position: "absolute", left: 0, bottom: 0, width: 7, height: 6, background: "#3d8b6a", borderRadius: 1 }} />
                <i style={{ position: "absolute", left: 6, bottom: 3, width: 6, height: 2, background: "#3d8b6a", transform: "rotate(-25deg)" }} />
            </span>
            <i style={{ position: "absolute", left: 13, top: 8, width: 2, height: 8, borderRadius: 1, background: "repeating-linear-gradient(#e6f7ff 0 2px, #3fa7e8 2px 3px)", boxShadow: "0 0 2px 0.5px rgba(111, 200, 255, 0.9)" }} />
        </span>
    </span>
);
// the cyclist's bike on its own, without him (the yellow frame, Bike data-v 3)
const BikeArt: React.FC = () => (
    <span style={{ position: "relative", display: "inline-block", width: 44, height: 26 }}>
        <Bike data-v={3} style={{ left: 0, top: 0 }}>
            <b />
            <s />
        </Bike>
    </span>
);
const gold = { color: T.lamp };
const SYMBOL: { [id: string]: React.ReactNode } = {
    // the elevators
    ding: <span style={{ fontSize: 28 }}>🔔</span>,
    doorOpen: <DoorIcon size={44} trim={1} />,
    alarm: <span style={{ fontSize: 28 }}>🚨</span>,
    powerCut: <span style={{ color: T.dim, fontSize: 30 }}><BoltIcon size={30} /></span>,
    powerOn: <span style={{ ...gold, fontSize: 30 }}><BoltIcon size={30} /></span>,
    repair: <BrokenDoors />,
    // your actions
    send: <span style={gold}><StarIcon size={32} /></span>,
    deny: <span style={{ color: T.dim }}><LockIcon size={30} /></span>,
    satLow: <span style={{ fontSize: 28 }}>😠</span>,
    satBack: <span style={{ fontSize: 28 }}>😌</span>,
    cheer: <span style={{ fontSize: 28 }}>{FACES.cheered || "😊"}</span>,
    lift: <span style={{ fontSize: 28 }}>☝️</span>,
    drop: <span style={{ fontSize: 28 }}>{FACES.dizzy || "😵"}</span>,
    engineer: <Portrait id="tech" known compact />,
    toggle: <ExpressPair />,
    // shop and news
    coin: <CoinIcon size={32} />,
    buy: <span style={gold}><CartIcon size={32} /></span>,
    good: <span style={{ fontSize: 28 }}>✅</span>,
    bad: <span style={{ fontSize: 28 }}>❌</span>,
    surge: <span style={{ fontSize: 28 }}>💬</span>,
    face: <span style={{ color: T.info }}><BookIcon size={30} /></span>,
    newItem: <span style={{ color: T.good }}><CartIcon size={32} /></span>,
    afford: <span style={{ color: T.lamp }}><CartIcon size={32} /></span>,
    grow: <span style={{ fontSize: 28 }}>🏗️</span>,
    start: <span style={{ color: T.good }}><PlayIcon size={30} /></span>,
    pause: <PauseIcon size={30} />,
    shopOpen: <span style={gold}><CartIcon size={32} /></span>,
    shopClose: <span style={{ color: T.dim }}><CartIcon size={32} /></span>,
    pickOk: <span style={{ fontSize: 28 }}>👍</span>,
    tap: <span style={{ fontSize: 28 }}>👆</span>,
    // the people
    sneeze: <span style={{ fontSize: 34 }}>{FACES.sneezing}</span>,
    scream: <span style={{ fontSize: 30 }}>😱</span>,
    gas: <Portrait id="gas" known compact />,
    laugh: <Portrait id="kid" known compact />,
    bark: <Portrait id="dogwalker" known compact />,
    yawn: <span style={{ fontSize: 34 }}>{FACES.yawning}</span>,
    whistle: <span style={{ fontSize: 30 }}>😗</span>,
    greet: <span style={{ fontSize: 28 }}>👋</span>,
    jump: <Portrait id="railing" known compact />,
    plug: <Portrait id="charger" known compact />,
    charge: <Portrait id="charger" known compact />,
    // the world
    windowOpen: <BuildingWindow />,
    bulb: <span style={{ fontSize: 28 }}>💡</span>,
    plant: <WateringArt />,
    balloon: <span style={{ fontSize: 28 }}>🎈</span>,
    balloonPop: <span style={{ fontSize: 28 }}>💢</span>,
    planeAway: <span style={{ fontSize: 28, display: "inline-block", transform: "rotate(-14deg)" }}>✈️</span>,
    ufoAway: <span style={{ fontSize: 28, display: "inline-block", filter: "hue-rotate(120deg) saturate(2.6) brightness(1.6)" }}>🛸</span>,
    ufo: <span style={{ fontSize: 28 }}>🛸</span>,
    bird: <span style={{ fontSize: 28 }}>🐦</span>,
    bat: <span style={{ fontSize: 28 }}>🦇</span>,
    // the pieces the building draws (Happenings.tsx, stickman/NewLooks.tsx) and the figures of the People tab
    drill: <HappeningArt kind="drill" />,
    drip: <HappeningArt kind="drip" />,
    meow: <CatArt coat={0} />,
    catangry: <CatArt coat={0} run />,
    purr: <Portrait id="catlady" known compact />,
    bell: <BikeArt />,
    freewheel: <BikeArt />,
    snore: <Portrait id="sleeper" known compact />
};

// One tile is one thing of the game, and a thing that makes several sounds has them all in its tile, played one after another, a press each
// (the lamps in its corner tell which). Several sounds are one thing when they are the same object or the same act: the doors open and
// close, the cat meows, runs off angry and purrs, the power goes and comes back. A sound that is one event stays whole (the lamp that
// fizzes and bursts, the jump and its dizzy landing), and two people or two pieces of news are never one tile.
const GROUPS: Array<{ title: string; things: string[][] }> = [
    // Three kinds, never by when a sound was added: what tells the player something from outside the building (the news, the coins, the
    // shop), what answers the player's own moves in the game, and everything the world of the game makes. The world is one grid, in an order
    // that keeps the neighbors together: the elevators, the building, the people, the things they carry, the animals, the sky.
    { title: "Notifications", things: [["surge"], ["good"], ["bad"], ["satLow", "satBack"], ["coin"], ["afford"], ["newItem"], ["grow"]] },
    { title: "Your actions", things: [["send"], ["deny"], ["cheer"], ["lift", "drop"], ["engineer"], ["toggle"]] },
    {
        title: "In the game world",
        things: [
            ["ding"], ["doorOpen", "doorClose"], ["repair"],
            ["alarm"], ["powerCut", "powerOn"], ["windowOpen", "windowClose"], ["bulb"], ["plant"], ["drill"], ["drip"],
            ["sneeze"], ["scream"], ["gas"], ["laugh"], ["yawn"], ["whistle"], ["greet"], ["jump"], ["snore"],
            ["bell", "freewheel"], ["plug", "charge"],
            ["bark"], ["meow", "catangry", "purr"],
            ["bird"], ["bat"], ["balloon", "balloonPop"], ["ufo", "ufoAway"], ["planeAway"]
        ]
    }
];

/** Every sound that can be discovered (samples still missing are left out). */
export const HEARABLE: string[] = GROUPS.flatMap(g => g.things.flat()).filter(id => id !== "plug" && id !== "charge");

// the name under the picture of a tile: always two lines tall (a longer name is cut after the second), so that a name on two lines does not move its picture
const NAME_BOX: React.CSSProperties = {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 2,
    overflow: "hidden",
    height: Math.ceil(FS.sm * 1.25 * 2),
    fontSize: FS.sm,
    color: T.muted,
    lineHeight: 1.25
};
const heading: React.CSSProperties = { margin: `${SP[5]}px 0 ${SP[2]}px`, fontSize: FS.lg, fontWeight: 600, color: T.text };
const grid = (min: number): React.CSSProperties => ({ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))`, gap: SP[2] });
export const SoundsPanel: React.FC<{ revealAll?: boolean }> = ({ revealAll }) => {
    const [, redraw] = useState(0);
    useEffect(() => {
        loadSamples();
        return onSoundChange(() => redraw(n => n + 1));
    }, []);
    const [lit, setLit] = useState("");
    const [level, setLevel] = useState(0);
    const previewing = useRef(false);
    useEffect(
        () => () => {
            if (previewing.current) {
                setMusic(0);
            }
        },
        []
    );
    const listen = (n: number) => {
        previewing.current = n > 0;
        setLevel(n);
        setMusic(n);
    };
    // a press stops whatever is sounding (the same sound or another) and plays the new one; a sound longer than 3 s is faded out at 3 s
    const later = useRef<number[]>([]);
    useEffect(() => () => later.current.forEach(t => window.clearTimeout(t)), []);
    const press = (id: string) => {
        later.current.forEach(t => window.clearTimeout(t));
        later.current = [];
        stopSounds();
        preview(id);
        let length = soundLength(id);
        if (id === "jump") {
            later.current.push(window.setTimeout(() => preview("dizzy"), 900)); // the jump lasts 0.9 s, then the landing
            length = 0.9 + soundLength("dizzy");
        }
        if (length > 3) {
            later.current.push(window.setTimeout(() => stopSounds(0.4), 2600)); // a long one is let fade away at 3 s
        }
        setLit(id);
        window.setTimeout(() => setLit(l => (l === id ? "" : l)), 220);
    };
    // the sound of each thing that was played last (by its first sound): the next press plays the one after it that has been heard
    const [last, setLast] = useState<{ [thing: string]: number }>({});
    const pressThing = (parts: string[], heard: boolean[]) => {
        const from = last[parts[0]];
        let i = from === undefined ? 0 : (from + 1) % parts.length;
        for (let n = 0; n < parts.length && !heard[i]; n++) {
            i = (i + 1) % parts.length;
        }
        setLast(l => ({ ...l, [parts[0]]: i }));
        press(parts[i]);
    };
    const synth = (id: string) => SOUNDS.find(s => s.id === id);
    const nameOf = (id: string) => SOUND_NAMES[id] || (synth(id) ? synth(id)!.name.replace(/\s*\(stand-in\)/, "") : id);
    return (
        <div data-silent="1">
            <StillStyle />
            <div style={{ display: "flex", alignItems: "center", gap: SP[3], flexWrap: "wrap", marginTop: SP[3] }}>
                <Btn small onClick={() => setMuted(!isMuted())}>
                    <SpeakerIcon off={isMuted()} /> {isMuted() ? "Unmute" : "Mute"}
                </Btn>
                <SliderField
                    caption="Volume"
                    ariaLabel="Volume"
                    value={getVolume()}
                    min={0}
                    max={1}
                    step={0.05}
                    readout={Math.round(getVolume() * 100) + "%"}
                    readoutWidth={34}
                    style={{ width: 260 }}
                    onChange={setVolume}
                />
            </div>

            <h3 style={heading}>Elevator music</h3>
            <Small>
                Pick the piece the elevators play (it plays once the Elevator music upgrade is bought). The upgrade has two levels, and the higher the level, the
                calmer: slower, softer, fewer voices. In stereo: the bass line is in the centre, doubled an octave higher to the left, and the tune of the
                right hand sits to the right (a gentle lean: the louder channel is about 2.8 times the quieter).
            </Small>
            <Small>
                Where things are heard: whoever makes a sound (a sneeze, a bark, a laugh, a talk) is heard where they stand, from far left at the left wall of the
                building through the centre at the shafts to far right at the right wall (strongly: the louder channel is several times the quieter), and the pan follows them as they walk; people in a cabin, the cars, the doors, the
                bell and the alarm are in the centre; the birds, the saucer, the bat and the balloon cross the stereo picture as they cross the sky.
            </Small>
            <div style={{ display: "flex", gap: SP[1], margin: `${SP[2]}px 0`, flexWrap: "wrap" }}>
                <Btn small primary={level === 1} onClick={() => listen(1)}>
                    Listen: level 1
                </Btn>
                <Btn small primary={level === 2} onClick={() => listen(2)}>
                    Listen: level 2
                </Btn>
                <Btn small disabled={level === 0} onClick={() => listen(0)}>
                    Stop
                </Btn>
            </div>
            <div style={grid(190)}>
                {PIECES.map(p => {
                    const on = getPiece() === p.id;
                    return (
                        <Tile
                            key={p.id}
                            on={on}
                            style={{ alignItems: "flex-start", textAlign: "left" }}
                            onClick={() => {
                                setPiece(p.id);
                                if (!level) {
                                    listen(1);
                                } else {
                                    setMusic(level);
                                }
                            }}
                        >
                            <span style={{ fontWeight: 600, fontSize: FS.md }}>{p.name}</span>
                            <span style={{ fontSize: FS.sm, color: T.muted, lineHeight: 1.35 }}>{p.about}</span>
                            <span style={{ fontSize: FS.xs, color: on ? T.lamp : T.dim, marginTop: "auto" }}>{on ? "Playing in the elevators" : "Press to choose and listen"}</span>
                        </Tile>
                    );
                })}
            </div>

            {GROUPS.map(g => {
                const things = g.things.map(t => t.filter(id => synth(id) || hasSample(id))).filter(t => t.length);
                if (!things.length) {
                    return null;
                }
                return (
                    <div key={g.title}>
                        <h3 style={heading}>{g.title}</h3>
                        <div style={grid(104)}>
                            {things.map(parts => {
                                // a sound the player has not heard yet is a dark shape (as the people of the catalog are); a thing is shown
                                // once one of its sounds has been heard, and only its heard sounds are played
                                const heard = parts.map(id => !!revealAll || isHeard(id));
                                const known = heard.some(h => h);
                                const at = last[parts[0]];
                                const id = parts[at !== undefined && heard[at] ? at : Math.max(0, heard.indexOf(true))];
                                const sounding = parts.indexOf(lit) >= 0;
                                return (
                                    <Tile
                                        key={parts[0]}
                                        style={{ position: "relative", justifyContent: "flex-start", gap: SP[2] }}
                                        title={known ? (synth(id) ? synth(id)!.use : nameOf(id)) : "You have not heard this one yet"}
                                        lit={sounding}
                                        disabled={!known}
                                        onClick={() => pressThing(parts, heard)}
                                    >
                                        {/* one little hall lamp for each sound of the thing, the one played last lit */}
                                        {known && <LampRow count={parts.length} on={at === undefined ? -1 : at} flash={sounding} dark={heard.map(h => !h)} />}
                                        {/* the picture stands still (pstill: every animation inside is held on one frame) in a box of its own height, and
                                            the name has room for two lines, so that every tile of the grid has its picture at the same height */}
                                        <span className="pstill" style={{ height: 58, flex: "none", display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1, filter: known ? "none" : "brightness(0) opacity(0.45)" }}>
                                            {SYMBOL[id] || SYMBOL[parts[0]] || <span style={{ fontSize: 28 }}>{ICON[id] || ICON[parts[0]] || "🔊"}</span>}
                                        </span>
                                        <span style={NAME_BOX}>{known ? nameOf(id) : <Veil />}</span>
                                    </Tile>
                                );
                            })}
                        </div>
                    </div>
                );
            })}

            <h3 style={heading}>Voices</h3>
            <Small style={{ maxWidth: 560 }}>
                The people never say real words: their speech bubbles are babbled. Play a conversation from the game: the first speaker is heard on the left,
                the second on the right (in the game the voice comes from where the speaker stands).
            </Small>
            <VoiceDemo />
        </div>
    );
};
