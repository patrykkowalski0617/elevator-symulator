import React from "react";
import styled, { css } from "styled-components";
import { PERSON } from "../../layers";
import { keyframes } from "../../style_mixin/keyframes";
import adasFace from "../../assets/easteregg/adas-face.png";
import sasiadFace from "../../assets/easteregg/sasiad-face.png";
import sasiad2Face from "../../assets/easteregg/sasiad2-face.png";
import { EggMan } from "../../game/easteregg";

// the men of the easter eggs (game/easteregg.ts): a photographed face in a circle where the others have their emoji, and clothes of their own.
// Everything sits inside the head box (StickManHead, 14x12); the body below starts at top: 12px.

// he shakes his head while his line sounds (the face and the cap turn together round the neck)
const shake = keyframes`
    0%, 100% { transform: rotate(0deg); }
    25% { transform: rotate(-13deg); }
    75% { transform: rotate(13deg); }
`;
const shaking = css`
    animation: ${shake} 0.45s ease-in-out infinite;
`;
// the face in a circle, bigger than an emoji head so that the photograph can be recognized; it stands on the neck (its bottom stays, it grows upwards).
// The first photograph has more background round the face: his circle is a little bigger
const FACE_PX = { 1: 21, 2: 19, 3: 20 };
const FACE = { 1: adasFace, 2: sasiadFace, 3: sasiad2Face };
/** the way each photograph looks */
const LOOKS_LEFT = { 1: false, 2: true, 3: true };
/** the color of the body of each */
export const EGG_COLOR = { 1: "#23262e", 2: "#6b7230", 3: "#4a5f7a" };
const NECK_Y = 13; // the bottom of the circle, in the head box
const Face = styled.img<{ px: number; talking?: boolean }>`
    position: absolute;
    transform-origin: 50% 100%;
    ${props => (props.talking ? shaking : "")}
    left: ${props => 7 - props.px / 2}px;
    top: ${props => NECK_Y - props.px}px;
    width: ${props => props.px}px;
    height: ${props => props.px}px;
    border-radius: 50%;
    z-index: ${PERSON.face};
    pointer-events: none;
`;
// the olive coat to the knees: sleeves, lapels, buttons; the dark legs show below it
const Coat = styled.svg`
    position: absolute;
    left: -1px;
    top: 12px;
    width: 16px;
    height: 23px;
    z-index: ${PERSON.held};
    overflow: visible;
    pointer-events: none;
`;
// the black flat cap: a soft crown pulled forward over a small peak
const Cap = styled.svg<{ talking?: boolean }>`
    position: absolute;
    transform-origin: 11px 23px;
    ${props => (props.talking ? shaking : "")}
    left: -4px;
    top: -10px;
    width: 22px;
    height: 11px;
    z-index: ${PERSON.worn};
    overflow: visible;
    pointer-events: none;
`;

// The photographs look their own way (Adaś to the right, his neighbours to the left: face to face in the car, as in the dialogues). A face always looks
// where its owner walks, so it is mirrored when he walks the other way
export const eggMirrored = (who: EggMan, walking: boolean, walksLeft: boolean): boolean => walking && walksLeft !== LOOKS_LEFT[who];
const flip: React.CSSProperties = { transform: "scaleX(-1)" };

export const EggLook = ({ who, talking, mirrored, part }: { who: EggMan; talking?: boolean; mirrored?: boolean; part?: "head" | "body" }) => (
    <>
        {part === "body" ? null : <Face style={mirrored ? flip : undefined} talking={talking} px={FACE_PX[who]} src={FACE[who]} alt="" draggable={false} />}
        {who !== 2 || part === "body" ? null : (
            <Cap style={mirrored ? flip : undefined} talking={talking} viewBox="0 0 18 9">
                <path d="M2.5 7 C1.5 2.5 5 0.6 10 0.8 C14.5 1 16.5 3.5 15.8 6 C11 4.6 6.5 5 2.5 7 Z" fill="#17181b" stroke="#000" strokeWidth="0.5" />
                <path d="M2.5 7 C1.2 7.2 0.2 7.8 0 8.6 C2 8.8 4.2 7.6 5.5 6 Z" fill="#000" />
            </Cap>
        )}
        {who !== 2 || part === "head" ? null : (
            <Coat viewBox="0 0 16 23">
                {/* the legs (knees at the hem) */}
                <path d="M4.5 17 h3 v5.5 h-3 z M8.5 17 h3 v5.5 h-3 z" fill="#2b2d33" />
                <path d="M3.2 0.8 C5 0 11 0 12.8 0.8 L14.6 4 L15.4 13 L13.4 13.4 L13 9 L13.6 18.6 C10 19.6 6 19.6 2.4 18.6 L3 9 L2.6 13.4 L0.6 13 L1.4 4 Z" fill="#6b7230" stroke="#3b3f16" strokeWidth="0.7" strokeLinejoin="round" />
                <path d="M8 4 V19" stroke="#3b3f16" strokeWidth="0.7" />
                <circle cx="9.4" cy="7.5" r="0.6" fill="#2a2d10" />
                <circle cx="9.4" cy="10.5" r="0.6" fill="#2a2d10" />
                <circle cx="9.4" cy="13.5" r="0.6" fill="#2a2d10" />
                {/* the fur collar: tufts, down to the lapels */}
                <g fill="#b89a72" stroke="#6e573a" strokeWidth="0.35">
                    {[[3.4, 1.6], [4.6, 2.9], [5.9, 4.1], [7, 5.3], [12.6, 1.6], [11.4, 2.9], [10.1, 4.1], [9, 5.3]].map(([x, y], i) => (
                        <circle key={i} cx={x} cy={y} r="1.45" />
                    ))}
                </g>
                {/* and the fur at the cuffs */}
                <path d="M0.5 12.4 L2.9 12.9 M15.5 12.4 L13.1 12.9" stroke="#b89a72" strokeWidth="1.8" strokeLinecap="round" />
            </Coat>
        )}
    </>
);
