import React, { useEffect, useRef, useState } from "react";
import { PIECES } from "../../game/muzak";
import { getPiece, getVolume, isMuted, onSoundChange, setMusic, setMuted, setPiece, setVolume } from "../../game/sound";
import { Btn, Row, Small } from "./GameStyled";
import { PlayIcon } from "./icons";
import { SP, T, FS } from "./theme";

// A tab of the catalog for every player: the settings of the sound and the elevator music (the piece to play, the volume).
// The music itself plays in the game once the Music upgrade is bought; here a piece can be listened to at each of its levels.
export const MusicPanel: React.FC = () => {
    const [, redraw] = useState(0);
    useEffect(() => onSoundChange(() => redraw(n => n + 1)), []);
    const previewed = useRef(false);
    useEffect(
        () => () => {
            if (previewed.current) {
                setMusic(0);
            }
        },
        []
    );
    const listen = (n: number) => {
        previewed.current = n > 0;
        setMusic(n);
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
            </Row>
            <h3 style={{ margin: `${SP[4]}px 0 ${SP[1]}px`, fontSize: FS.lg }}>Elevator music</h3>
            <Small>
                Choose the piece the lifts play. The Music upgrade has levels, and the higher the level, the calmer it is (slower, softer, fewer voices).
            </Small>
            {PIECES.map(p => (
                <label key={p.id} style={{ display: "flex", gap: SP[2], alignItems: "flex-start", padding: `${SP[1]}px 0`, cursor: "pointer" }}>
                    <input type="radio" name="piece" checked={getPiece() === p.id} onChange={() => setPiece(p.id)} />
                    <span>
                        <b>{p.name}</b>
                        <Small>{p.about}</Small>
                    </span>
                </label>
            ))}
            <Row style={{ justifyContent: "flex-start" }}>
                {[1, 2].map(n => (
                    <Btn key={n} small onClick={() => listen(n)}>
                        <PlayIcon /> Level {n}
                    </Btn>
                ))}
                <Btn small onClick={() => listen(0)}>
                    Stop
                </Btn>
            </Row>
        </div>
    );
};
