import React, { useEffect, useRef, useState } from "react";
import { PIECES } from "../../game/muzak";
import { SOUNDS, getPiece, getVolume, hasSample, isMuted, loadSamples, onSoundChange, play, setMusic, setMuted, setPiece, setVolume } from "../../game/sound";
import { Btn, Small } from "./GameStyled";
import { SpeakerIcon } from "./icons";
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
                                    <span style={{ fontSize: 26, lineHeight: 1 }}>{ICON[id] || "🔊"}</span>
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
