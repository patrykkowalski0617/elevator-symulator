import React, { useEffect, useState } from "react";
import { SOUNDS, WANTED, getVolume, hasSample, isMuted, loadSamples, onSoundChange, play, sampleCount, setMuted, setVolume } from "../../game/sound";
import { Btn, Row, Small } from "./GameStyled";
import { PlayIcon } from "./icons";
import { VoiceDemo } from "./VoiceDemo";
import { SP, T, FS } from "./theme";

// DEVELOPMENT ONLY: a tab of the catalog. Every sound of the game in one place: the synthesised ones (press play), and the samples that are still wanted,
// with what to record, how long, and where the game would play it. A sample put into public/sounds/<id>.mp3 (or .ogg / .wav) is
// found after a reload (or "Look for samples") and replaces the synthesis.
const line: React.CSSProperties = { borderTop: `1px solid ${T.line}`, padding: `${SP[2]}px 0`, display: "flex", gap: SP[2], alignItems: "flex-start" };
const tag = (on: boolean, text: string) => (
    <span style={{ fontSize: FS.xs, padding: "1px 6px", borderRadius: 6, border: `1px solid ${on ? T.good : T.line}`, color: on ? T.good : T.dim, whiteSpace: "nowrap" }}>{text}</span>
);

export const SoundPanel: React.FC = () => {
    const [, redraw] = useState(0);
    useEffect(() => onSoundChange(() => redraw(n => n + 1)), []);
    const [looking, setLooking] = useState(false);
    const look = async () => {
        setLooking(true);
        await loadSamples(true);
        setLooking(false);
        redraw(n => n + 1);
    };
    return (
        <div>
                <Row>
                    <Btn small onClick={() => setMuted(!isMuted())}>
                        {isMuted() ? "Muted: unmute" : "Sound on: mute"}
                    </Btn>
                    <label style={{ display: "flex", alignItems: "center", gap: SP[2], fontSize: FS.sm, color: T.muted }}>
                        Volume
                        <input type="range" min={0} max={1} step={0.05} value={getVolume()} onChange={e => setVolume(parseFloat(e.target.value))} />
                    </label>
                    <Btn small onClick={look} disabled={looking}>
                        {looking ? "Looking..." : `Look for samples (${sampleCount()} found)`}
                    </Btn>
                </Row>
                <Small>Press a page control once first: browsers keep a page silent until the player has touched it. Every pitch is a note of C major (the beeps use its pentatonic scale), so the sounds always go well together, and with the muzak.</Small>

                <h3 style={{ margin: `${SP[4]}px 0 ${SP[1]}px`, fontSize: FS.lg }}>Voices</h3>
                <Small>People do not talk in words, they babble in low, soft notes of the same key. Every press plays another conversation.</Small>
                <VoiceDemo />

                <h3 style={{ margin: `${SP[4]}px 0 ${SP[1]}px`, fontSize: FS.lg }}>Synthesised ({SOUNDS.length})</h3>
                {SOUNDS.map(s => (
                    <div key={s.id} style={line}>
                        <Btn small aria-label={"Play " + s.name} onClick={() => play(s.id, true)}>
                            <PlayIcon />
                        </Btn>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600 }}>
                                {s.name} <span style={{ color: T.dim, fontWeight: 400 }}>{s.id}</span> {hasSample(s.id) ? tag(true, "sample in use") : null}
                            </div>
                            <Small>{s.use}</Small>
                        </div>
                    </div>
                ))}

                <h3 style={{ margin: `${SP[4]}px 0 ${SP[1]}px`, fontSize: FS.lg }}>Samples wanted ({WANTED.length})</h3>
                <Small>
                    Put the file at <b>public/sounds/&lt;id&gt;.mp3</b> (or .ogg / .wav). For a build also list it in public/sounds/index.json as {"{"}"files": ["ding.mp3"]{"}"}.
                </Small>
                {WANTED.map(w => {
                    const has = hasSample(w.id);
                    const synth = SOUNDS.some(s => s.id === w.id);
                    return (
                        <div key={w.id} style={line}>
                            <Btn small aria-label={"Play " + w.name} disabled={!has && !synth} onClick={() => play(w.id, true)}>
                                <PlayIcon />
                            </Btn>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontWeight: 600, display: "flex", gap: SP[1], flexWrap: "wrap", alignItems: "center" }}>
                                    {w.name} <span style={{ color: T.dim, fontWeight: 400 }}>{w.id}</span>
                                    {has ? tag(true, "loaded") : tag(false, "missing")}
                                    {tag(w.wired, w.wired ? "wired in" : "not wired yet")}
                                    {tag(false, w.loop ? "loop " + w.length : w.length)}
                                </div>
                                <Small>{w.what}</Small>
                                <Small>Plays: {w.where}</Small>
                            </div>
                        </div>
                    );
                })}
        </div>
    );
};
