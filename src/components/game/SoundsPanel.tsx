import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { PIECES } from "../../game/muzak";
import { SOUNDS, getPiece, getVolume, hasSample, isHeard, isMuted, loadSamples, onSoundChange, play, preview, soundLength, stopSounds, setMusic, setMuted, setPiece, setVolume } from "../../game/sound";
import { Btn, Small } from "./GameStyled";
import { BoltIcon, BookIcon, CartIcon, CoinIcon, LockIcon, MoonIcon, PauseIcon, PlayIcon, SpeakerIcon, StarIcon, SunIcon } from "./icons";
import { DoorIcon } from "./DoorIcon";
import { SkyWindow } from "../floor/FloorStyled";
import { Portrait, StillStyle } from "./CatalogPortrait";
import { FACES } from "../stickman/StickMan";
import { VoiceDemo } from "./VoiceDemo";
import { R, SP, T, FS } from "./theme";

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
    doorOpen: "Door open/close",
    windowOpen: "Window creak",
    repair: "Repair"
};
const ICON: { [id: string]: string } = {
    ding: "🔔", doorOpen: "🚪", alarm: "🚨", powerCut: "🔌", powerOn: "💡",
    send: "⬆️", deny: "⛔", satLow: "😠", cheer: "😊", lift: "☝️", drop: "👇", engineer: "🧰", toggle: "🔀",
    coin: "💵", buy: "🛒", good: "✅", bad: "❌", surge: "💬", face: "🙂",
    sneeze: "🤧", scream: "😱", gas: "💨", laugh: "😄", bark: "🐕", yawn: "🥱", whistle: "😗", greet: "👋",
    repair: "🔨", newItem: "🆕", afford: "💵", grow: "🏗️", start: "▶️", pause: "⏸️", shopOpen: "🏪", shopClose: "🏪", pickOk: "👍", tap: "👆",
    jump: "🤸", dizzy: "😵", plug: "🔌", charge: "🔋",
    windowOpen: "🪟", bulb: "💡", plant: "🪴", balloon: "🎈", ufo: "🛸", bird: "🐦", flock: "🕊️", bat: "🦇", dawn: "🌅", dusk: "🌇"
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
    plant: <span style={{ fontSize: 28 }}>🌱</span>,
    balloon: <span style={{ fontSize: 28 }}>🎈</span>,
    ufo: <span style={{ fontSize: 28 }}>🛸</span>,
    bird: <span style={{ fontSize: 28 }}>🐦</span>,
    bat: <span style={{ fontSize: 28 }}>🦇</span>
};

const GROUPS: Array<{ title: string; ids: string[] }> = [
    { title: "The elevators", ids: ["ding", "doorOpen", "alarm", "powerCut", "powerOn", "repair"] },
    { title: "Your actions", ids: ["send", "deny", "cheer", "lift", "drop", "engineer", "toggle"] },
    { title: "Shop and news", ids: ["surge", "good", "bad", "satLow", "coin", "afford", "newItem", "grow"] },
    { title: "The people", ids: ["sneeze", "scream", "gas", "laugh", "bark", "yawn", "whistle", "greet", "jump", "plug", "charge"] },
    { title: "The world", ids: ["windowOpen", "bulb", "plant", "balloon", "ufo", "bird", "bat"] }
];

/** Every sound that can be discovered (samples still missing are left out). */
export const HEARABLE: string[] = GROUPS.flatMap(g => g.ids).filter(id => id !== "plug" && id !== "charge");

const heading: React.CSSProperties = { margin: `${SP[5]}px 0 ${SP[2]}px`, fontSize: FS.lg, fontWeight: 600, color: T.text };
const grid = (min: number): React.CSSProperties => ({ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))`, gap: SP[2] });
// the volume: a slim track that fills with the lamp color up to the knob, as short as a slider should be (never the width of the page)
const Slider = styled.input`
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 20px;
    margin: 0;
    background: transparent;
    cursor: pointer;
    &:focus {
        outline: none;
    }
    &::-webkit-slider-runnable-track {
        height: 6px;
        border-radius: 3px;
        background: linear-gradient(to right, ${T.lamp} 0, ${T.lamp} var(--fill, 0%), ${T.line} var(--fill, 0%), ${T.line} 100%);
    }
    &::-moz-range-track {
        height: 6px;
        border-radius: 3px;
        background: ${T.line};
    }
    &::-moz-range-progress {
        height: 6px;
        border-radius: 3px;
        background: ${T.lamp};
    }
    &::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 16px;
        height: 16px;
        margin-top: -5px;
        border-radius: 50%;
        background: ${T.plateHi};
        border: 2px solid ${T.lamp};
        box-shadow: 0 0 6px ${T.lampGlow};
    }
    &::-moz-range-thumb {
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: ${T.plateHi};
        border: 2px solid ${T.lamp};
        box-shadow: 0 0 6px ${T.lampGlow};
    }
    &:focus-visible::-webkit-slider-thumb {
        box-shadow: 0 0 0 3px ${T.lampGlow};
    }
`;

const tile = (on: boolean, lit: boolean): React.CSSProperties => ({
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: SP[1],
    padding: `${SP[3]}px ${SP[2]}px`,
    borderRadius: R.lg,
    background: lit ? T.plateHi : T.plate,
    border: `1px solid ${on ? T.lamp : T.line}`,
    boxShadow: on ? `0 0 0 1px ${T.lamp}, 0 0 14px ${T.lampGlow}` : "none",
    color: T.text,
    cursor: "pointer",
    font: "inherit",
    textAlign: "center",
    transition: "background 0.15s, border-color 0.15s, transform 0.1s",
    transform: lit ? "scale(0.97)" : "none"
});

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
        if (id === "windowOpen") {
            later.current.push(window.setTimeout(() => preview("windowClose"), (soundLength("windowOpen") + 0.5) * 1000)); // open, then close
            length += 0.5 + soundLength("windowClose");
        }
        if (id === "doorOpen") {
            later.current.push(window.setTimeout(() => preview("doorClose"), 1700)); // open, then close
            length = 0; // (it is short: no fade)
        }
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
    const synth = (id: string) => SOUNDS.find(s => s.id === id);
    const nameOf = (id: string) => SOUND_NAMES[id] || (synth(id) ? synth(id)!.name.replace(/\s*\(stand-in\)/, "") : id);
    return (
        <div data-silent="1">
            <StillStyle />
            <div style={{ display: "flex", alignItems: "center", gap: SP[3], flexWrap: "wrap", marginTop: SP[3] }}>
                <Btn small onClick={() => setMuted(!isMuted())}>
                    <SpeakerIcon off={isMuted()} /> {isMuted() ? "Unmute" : "Mute"}
                </Btn>
                <label style={{ display: "flex", alignItems: "center", gap: SP[2], fontSize: FS.sm, color: T.muted, width: 260, maxWidth: "100%" }}>
                    Volume
                    <Slider
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={getVolume()}
                        style={{ ["--fill" as any]: Math.round(getVolume() * 100) + "%" }}
                        onChange={e => setVolume(parseFloat(e.target.value))}
                    />
                    <span style={{ minWidth: 34, textAlign: "right" }}>{Math.round(getVolume() * 100)}%</span>
                </label>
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
                        <button
                            key={p.id}
                            style={{ ...tile(on, false), alignItems: "flex-start", textAlign: "left", gap: SP[1] }}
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
                        </button>
                    );
                })}
            </div>

            {GROUPS.map(g => {
                const ids = g.ids.filter(id => synth(id) || hasSample(id));
                if (!ids.length) {
                    return null;
                }
                return (
                    <div key={g.title}>
                        <h3 style={heading}>{g.title}</h3>
                        <div style={grid(104)}>
                            {ids.map(id => {
                                // a sound the player has not heard yet is a dark shape with a question mark (as the people of the catalog are)
                                const known = !!revealAll || isHeard(id);
                                return (
                                    <button
                                        key={id}
                                        title={known ? (synth(id) ? synth(id)!.use : nameOf(id)) : "You have not heard this one yet"}
                                        style={{ ...tile(false, lit === id), cursor: known ? "pointer" : "default" }}
                                        disabled={!known}
                                        onClick={() => press(id)}
                                    >
                                        <span style={{ height: 58, display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1, filter: known ? "none" : "brightness(0) opacity(0.45)" }}>
                                            {SYMBOL[id] || <span style={{ fontSize: 28 }}>{ICON[id] || "🔊"}</span>}
                                        </span>
                                        <span style={{ fontSize: FS.sm, color: T.muted, lineHeight: 1.25 }}>{known ? nameOf(id) : "?"}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                );
            })}

            <h3 style={heading}>Voices</h3>
            <Small>
                The people do not talk in words, they babble in low, soft notes of the same key. Every press plays another conversation. The first speaks from the left, the second from the
                right (in the game the pan follows where the speaker stands; in a cabin it is the centre).
            </Small>
            <VoiceDemo />
        </div>
    );
};
