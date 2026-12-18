import React, { useEffect, useRef, useState } from "react";
import { PIECES } from "../../game/muzak";
import { SOUNDS, getPiece, getVolume, hasSample, isMuted, loadSamples, onSoundChange, play, setMusic, setMuted, setPiece, setVolume } from "../../game/sound";
import { Btn, Small } from "./GameStyled";
import { BoltIcon, BookIcon, CartIcon, CoinIcon, LockIcon, MoonIcon, PauseIcon, PlayIcon, SpeakerIcon, StarIcon, SunIcon } from "./icons";
import { DoorIcon } from "./DoorIcon";
import { Portrait } from "./CatalogPortrait";
import { FACES } from "../stickman/StickMan";
import { VoiceDemo } from "./VoiceDemo";
import { R, SP, T, FS } from "./theme";

// The sounds tab of the catalog, for everybody: the volume, the elevator music to choose from, every sound of the game as a tile to press,
// and the babble of the people.

const SOUND_NAMES: { [id: string]: string } = {
    sneeze: "Sneeze",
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
    dawn: "Dawn",
    dusk: "Dusk",
    dizzy: "Dizzy landing"
};
const ICON: { [id: string]: string } = {
    ding: "🔔", doorOpen: "🚪", doorClose: "🚪", buzz: "📟", breakdown: "🔧", alarm: "🚨", powerCut: "🔌", powerOn: "💡",
    send: "⬆️", deny: "⛔", cheer: "😊", lift: "☝️", drop: "👇", engineer: "🧰", toggle: "🔀",
    coin: "🪙", buy: "🛒", good: "✅", bad: "❌", surge: "✨", face: "🙂", vip: "🎩",
    sneeze: "🤧", gas: "💨", laugh: "😄", bark: "🐕", yawn: "🥱", whistle: "😗", greet: "👋",
    repair: "🔨", fixed: "🛠️", newItem: "🆕", afford: "💰", grow: "🏗️", win: "🏆", lose: "😞", start: "▶️", pause: "⏸️", resume: "⏯️", shopOpen: "🏪", shopClose: "🏪", pickOk: "👍", tap: "👆",
    jump: "🤸", dizzy: "😵", phone: "📱", rustle: "🛍️", roll: "🛞", steps: "👣", plug: "🔌", charge: "🔋",
    windowOpen: "🪟", windowClose: "🪟", bulb: "💡", plant: "🪴", balloon: "🎈", plane: "✈️", ufo: "🛸", bird: "🐦", flock: "🕊️", bat: "🦇", dawn: "🌅", dusk: "🌇"
};
// The picture of each sound: the figure that makes it in the building (the same drawings as the People tab of the catalog), the doors, the coin,
// the star of the "send" button, the faces of the game, or a plain emoji where nothing in the game is more telling. All emoji are old ones
// (newer ones are empty boxes on some systems).
const Window: React.FC<{ open?: boolean }> = ({ open }) => (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="3" width="16" height="18" rx="1" />
        {open ? <path d="M4 3l6 2v14l-6 2z M10 5v14" fill="rgba(160,200,255,0.25)" /> : <path d="M12 3v18M4 12h16" />}
    </svg>
);
const Lamp: React.FC<{ color: string }> = ({ color }) => (
    <span style={{ width: 22, height: 22, borderRadius: "50%", background: color, boxShadow: `0 0 12px 2px ${color}`, display: "inline-block" }} />
);
const gold = { color: T.lamp };
const SYMBOL: { [id: string]: React.ReactNode } = {
    // the lifts
    ding: <span style={{ fontSize: 28 }}>🔔</span>,
    doorOpen: <DoorIcon size={44} trim={1} />,
    doorClose: <DoorIcon size={44} />,
    buzz: <Lamp color="#e5604f" />,
    breakdown: <span style={{ fontSize: 28 }}>🔧</span>,
    alarm: <span style={{ fontSize: 28 }}>🚨</span>,
    powerCut: <span style={{ color: T.dim, fontSize: 30 }}><BoltIcon size={30} /></span>,
    powerOn: <span style={{ ...gold, fontSize: 30 }}><BoltIcon size={30} /></span>,
    repair: <Portrait id="tech" known compact />,
    fixed: <Portrait id="tech" known compact />,
    // your actions
    send: <span style={gold}><StarIcon size={32} /></span>,
    deny: <span style={{ color: T.dim }}><LockIcon size={30} /></span>,
    cheer: <span style={{ fontSize: 28 }}>{FACES.cheered || "😊"}</span>,
    lift: <span style={{ fontSize: 28 }}>☝️</span>,
    drop: <span style={{ fontSize: 28 }}>{FACES.dizzy || "😵"}</span>,
    engineer: <Portrait id="tech" known compact />,
    toggle: <DoorIcon size={44} trim={2} />,
    // shop and news
    coin: <CoinIcon size={32} />,
    buy: <span style={gold}><CartIcon size={32} /></span>,
    good: <span style={{ fontSize: 28 }}>✅</span>,
    bad: <span style={{ fontSize: 28 }}>❌</span>,
    surge: <span style={{ fontSize: 28 }}>✨</span>,
    face: <span style={{ color: T.info }}><BookIcon size={30} /></span>,
    vip: <Portrait id="vip" known compact />,
    newItem: <span style={{ color: T.good }}><CartIcon size={32} /></span>,
    afford: <CoinIcon size={32} />,
    grow: <span style={{ fontSize: 28 }}>🏗️</span>,
    win: <span style={gold}><StarIcon size={34} /></span>,
    lose: <span style={{ fontSize: 28 }}>😞</span>,
    start: <span style={{ color: T.good }}><PlayIcon size={30} /></span>,
    pause: <PauseIcon size={30} />,
    resume: <span style={{ color: T.good }}><PlayIcon size={30} /></span>,
    shopOpen: <span style={gold}><CartIcon size={32} /></span>,
    shopClose: <span style={{ color: T.dim }}><CartIcon size={32} /></span>,
    pickOk: <span style={{ fontSize: 28 }}>👍</span>,
    tap: <span style={{ fontSize: 28 }}>👆</span>,
    // the people
    sneeze: <Portrait id="sniffle" known compact />,
    gas: <Portrait id="gas" known compact />,
    laugh: <Portrait id="kid" known compact />,
    bark: <Portrait id="dogwalker" known compact />,
    yawn: <Portrait id="nightshift" known compact />,
    whistle: <span style={{ fontSize: 30 }}>😗</span>,
    greet: <span style={{ fontSize: 28 }}>👋</span>,
    jump: <Portrait id="railing" known compact />,
    dizzy: <span style={{ fontSize: 30 }}>{FACES.dizzy || "😵"}</span>,
    phone: <Portrait id="phone" known compact />,
    rustle: <Portrait id="shopper" known compact />,
    roll: <Portrait id="wheelchair" known compact />,
    steps: <Portrait id="late" known compact />,
    plug: <Portrait id="charger" known compact />,
    charge: <Portrait id="charger" known compact />,
    // the world
    windowOpen: <Window open />,
    windowClose: <Window />,
    bulb: <span style={{ fontSize: 28 }}>💡</span>,
    plant: <span style={{ fontSize: 28 }}>🌱</span>,
    balloon: <span style={{ fontSize: 28 }}>🎈</span>,
    plane: <span style={{ fontSize: 28 }}>✈️</span>,
    ufo: <span style={{ fontSize: 28 }}>🛸</span>,
    bird: <span style={{ fontSize: 28 }}>🐦</span>,
    bat: <span style={{ fontSize: 28 }}>🦇</span>,
    dawn: <span style={{ color: T.lamp }}><SunIcon size={32} /></span>,
    dusk: <span style={{ color: T.info }}><MoonIcon size={32} /></span>
};

const GROUPS: Array<{ title: string; ids: string[] }> = [
    { title: "The lifts", ids: ["ding", "doorOpen", "doorClose", "buzz", "breakdown", "alarm", "powerCut", "powerOn", "repair", "fixed"] },
    { title: "Your actions", ids: ["send", "deny", "cheer", "lift", "drop", "engineer", "toggle"] },
    { title: "Shop and news", ids: ["coin", "buy", "good", "bad", "surge", "face", "vip", "newItem", "afford", "grow", "win", "lose", "start", "pause", "resume", "shopOpen", "shopClose", "pickOk", "tap"] },
    { title: "The people", ids: ["sneeze", "gas", "laugh", "bark", "yawn", "whistle", "greet", "jump", "dizzy", "phone", "rustle", "roll", "steps", "plug", "charge"] },
    { title: "The world", ids: ["windowOpen", "windowClose", "bulb", "plant", "balloon", "plane", "ufo", "bird", "bat", "dawn", "dusk"] }
];

const heading: React.CSSProperties = { margin: `${SP[5]}px 0 ${SP[2]}px`, fontSize: FS.lg, fontWeight: 600, color: T.text };
const grid = (min: number): React.CSSProperties => ({ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))`, gap: SP[2] });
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

export const SoundsPanel: React.FC = () => {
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
    const press = (id: string) => {
        play(id, true);
        setLit(id);
        window.setTimeout(() => setLit(l => (l === id ? "" : l)), 220);
    };
    const synth = (id: string) => SOUNDS.find(s => s.id === id);
    const nameOf = (id: string) => SOUND_NAMES[id] || (synth(id) ? synth(id)!.name.replace(/\s*\(stand-in\)/, "") : id);
    return (
        <div data-silent="1">
            <div style={{ display: "flex", alignItems: "center", gap: SP[3], flexWrap: "wrap", marginTop: SP[3] }}>
                <Btn small onClick={() => setMuted(!isMuted())}>
                    <SpeakerIcon off={isMuted()} /> {isMuted() ? "Unmute" : "Mute"}
                </Btn>
                <label style={{ display: "flex", alignItems: "center", gap: SP[2], fontSize: FS.sm, color: T.muted, flex: 1, minWidth: 180 }}>
                    Volume
                    <input type="range" min={0} max={1} step={0.05} value={getVolume()} onChange={e => setVolume(parseFloat(e.target.value))} style={{ flex: 1, accentColor: T.lamp } as React.CSSProperties} />
                </label>
            </div>

            <h3 style={heading}>Elevator music</h3>
            <Small>
                Pick the piece the lifts play (it plays once the Elevator music upgrade is bought). The upgrade has two levels, and the higher the level, the
                calmer: slower, softer, fewer voices.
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
                            <span style={{ fontSize: FS.xs, color: on ? T.lamp : T.dim, marginTop: "auto" }}>{on ? "Playing in the lifts" : "Press to choose and listen"}</span>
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
                            {ids.map(id => (
                                <button key={id} title={synth(id) ? synth(id)!.use : nameOf(id)} style={tile(false, lit === id)} onClick={() => press(id)}>
                                    <span style={{ height: 58, display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1, overflow: "hidden" }}>{SYMBOL[id] || <span style={{ fontSize: 28 }}>{ICON[id] || "🔊"}</span>}</span>
                                    <span style={{ fontSize: FS.sm, color: T.muted, lineHeight: 1.25 }}>{nameOf(id)}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                );
            })}

            <h3 style={heading}>Voices</h3>
            <Small>The people do not talk in words, they babble in low, soft notes of the same key. Every press plays another conversation.</Small>
            <VoiceDemo />
        </div>
    );
};
