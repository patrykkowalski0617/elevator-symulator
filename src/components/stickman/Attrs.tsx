import React from "react";
import { FlatCap, Hat } from "./StickManStyled";

// What makes a kind of guest recognisable: the building, the catalog portraits and the catalog animations all draw it from this one table,
// so a character cannot look different in one place than in another.

export interface Prop {
    e: string; // an emoji
    l: number; // pixels from the left of the head
    t: number; // pixels from the top of the head
    s?: number; // font size
    r?: number; // rotation, degrees
}
export interface Attr {
    hat?: boolean; // the engineer's hard hat
    cap?: number; // a flat cap (its tone)
    bigCap?: boolean; // a big one, as wide as the head and a little more
    glasses?: boolean; // two rings and a bridge, drawn over the eyes
    suit?: boolean; // a white shirt front, a red tie and lapels on a gray jacket (the VIP, the investors)
    props: Prop[];
}

const CASE: Prop = { e: "💼", l: 6, t: 18 };

export const ATTRS: { [key: string]: Attr } = {
    vip: { suit: true, props: [CASE] },
    late: { props: [CASE] }, // the puff of speed above his head is the mood "rushing"
    tech: { hat: true, props: [{ e: "🔧", l: -10, t: 17, s: 11, r: -30 }] }, // the toolbox is his gear (Gear in StickManStyled)
    elder: { cap: 1, bigCap: true, glasses: true, props: [] },
    kid: { props: [] }, // no lollipop any more; the balloon is his gear (Gear in StickManStyled)
    // a apartment showing: the buyers take photos of everything, the real estate agent holds the clipboard and the keys
    tour: { props: [{ e: "📷", l: 6, t: 18, s: 9 }] },
    tourlead: { props: [{ e: "📋", l: 6, t: 16, s: 10 }, { e: "🔑", l: -9, t: 14, s: 9, r: -20 }] },
    // the man in the bowler hat: a notebook he keeps writing in (the hat is drawn by HeadGear)
    inspector: { props: [{ e: "📓", l: 6, t: 17, s: 9 }] },
    hop: { props: [] } // the railing jumper: only dark clothes (nothing on his head: the headband was taken off)
};

/** which table entry a person in the building has, if any */
export const attrKey = (d: { kind?: string; vip?: boolean; look?: string; late?: boolean }): string | undefined =>
    d.kind === "tech"
        ? "tech"
        : d.kind === "elder"
        ? "elder"
        : d.kind === "kid"
        ? "kid"
        : d.vip
        ? "vip"
        : d.look === "tour" || d.look === "tourlead" || d.look === "hop" || d.look === "inspector"
        ? d.look
        : d.late
        ? "late"
        : undefined;

/** the pieces of a character, drawn inside its head (they are positioned from the top left of the head) */
/** everything worn on the head or the face, as one piece (z-index 2, like the headphones: the bowed face is a turned element and would cover anything that has none): when the head is bowed over the phone it turns with the face (the same turn as the music lover's headphones) */
export const HeadWear = ({ bow, children }: { bow?: React.CSSProperties; children?: React.ReactNode }) => (
    <span style={{ position: "absolute", left: 0, top: 0, zIndex: 2, pointerEvents: "none", ...bow }}>{children}</span>
);

export const Attrs = ({ k, bow }: { k: string | undefined; bow?: React.CSSProperties }) => {
    const a = k ? ATTRS[k] : undefined;
    if (!a) {
        return null;
    }
    return (
        <>
            {a.hat || a.cap || a.glasses ? (
                <HeadWear bow={bow}>
            {a.hat ? <Hat /> : null}
            {a.cap ? <FlatCap tone={a.cap} big={a.bigCap} /> : null}
            {a.glasses ? (
                <svg width="14" height="12" viewBox="0 0 14 12" style={{ position: "absolute", left: 1.5, top: 0.5, zIndex: 3, pointerEvents: "none" }}>
                    <g fill="none" stroke="#1b1b1b" strokeWidth="0.9">
                        <circle cx="4.7" cy="5.2" r="2" />
                        <circle cx="9.3" cy="5.2" r="2" />
                        <path d="M6.7 5.0 Q7 4.2 7.3 5.0" />
                    </g>
                </svg>
            ) : null}
                </HeadWear>
            ) : null}
            {a.suit ? (
                <svg width="10" height="14" viewBox="0 0 10 14" style={{ position: "absolute", left: 2, top: 13, zIndex: 3, pointerEvents: "none" }}>
                    <path d="M1.8 0 L5 5.6 L8.2 0 Z" fill="#f4f4f0" />
                    <path d="M1.2 0 L4.4 6.4 L3.2 0 Z M8.8 0 L5.6 6.4 L6.8 0 Z" fill="#2a2f3b" />
                    <path d="M4.3 1.2 L5.7 1.2 L5.5 2.2 L6 7.4 L5 8.6 L4 7.4 L4.5 2.2 Z" fill="#c8202a" />
                </svg>
            ) : null}
            {a.props.map((p, i) => (
                <span data-prop="1"
                    key={i}
                    style={{ position: "absolute", left: p.l, top: p.t, fontSize: p.s || 10, lineHeight: 1, transform: p.r ? `rotate(${p.r}deg)` : undefined, zIndex: 3, pointerEvents: "none" }}
                >
                    {p.e}
                </span>
            ))}
        </>
    );
};
