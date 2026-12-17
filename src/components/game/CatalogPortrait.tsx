import React from "react";
import { FACES, EXTRAS } from "../stickman/StickMan";
import { INK } from "../../layout";
import { Attrs } from "../stickman/Attrs";
import { ChargePhone, Socket, StickManStyled, StickManHead, Gear, PhoneHeld, PatienceBox, PatienceBar, Cheers, FartCloud, PartyHat, HeadGear, DogPet, Headlamp, Headphones, MusicNotes, Thermos, ShoppingBags, ParcelBox, FlatCap } from "../stickman/StickManStyled";

// A still portrait of a kind of guest for the catalog card. The body, the face and the gear are the building's own pieces, and what makes the
// character recognisable (hat, glasses, flag, lollipop, ...) comes from the same table as in the building (stickman/Attrs.tsx): the portrait,
// the animation next to it and the game cannot differ.

type Figure = { cloud?: boolean; color: string; face: string; gear?: string; attr?: string; phone?: boolean; charging?: boolean; small?: boolean; bar?: boolean; mood?: string; head?: React.ReactNode };

const GUEST = "#3f7fb7";
const FIGURES: { [id: string]: Figure[] } = {
    guest: [{ color: GUEST, face: FACES.calm, bar: true }],
    vip: [{ color: "#3d4352", face: FACES.calm, attr: "vip" }],
    late: [{ color: GUEST, face: FACES.rushing, mood: "rushing", attr: "late" }],
    wheelchair: [{ color: GUEST, face: FACES.calm, gear: "wheelchair" }],
    stroller: [{ color: "#b0587a", face: FACES.calm, gear: "stroller" }],
    cart: [{ color: "#5d8a4a", face: FACES.working, gear: "cart" }],
    kid: [{ color: "#d4793a", face: FACES.playful, small: true, gear: "kid", attr: "kid" }],
    tech: [{ color: "#e8791c", face: FACES.calm, gear: "tech", attr: "tech" }],
    elder: [{ color: "#7b6a8f", face: FACES.calm, gear: "elder", attr: "elder" }],
    tour: [
        { color: "#2f8f9d", face: FACES.chatting, attr: "tourlead" },
        { color: "#2f8f9d", face: FACES.chatting, attr: "tour" },
        { color: "#2f8f9d", face: FACES.chatting, attr: "tour" },
        { color: "#2f8f9d", face: FACES.chatting, attr: "tour" }
    ],
    phone: [{ color: GUEST, face: FACES.phone, phone: true }],
    // the phone hangs on its cable from the wall socket: not somebody on the phone, somebody whose battery is flat
    charger: [{ color: GUEST, face: FACES.calm, charging: true }],
    delegation: [0, 1, 2].map(() => ({ color: "#3d4352", face: FACES.calm, attr: "vip" })),
    bowler: [{ color: "#2b2b30", face: FACES.unamused, attr: "inspector", head: <HeadGear gear="bowler" /> }],
    // the face after the jump, with the stars over the head (the best-known moment of the jumper)
    railing: [{ color: "#3a3a44", face: FACES.dizzy, mood: "dizzy", attr: "hop" }],
    // the guests of the little surprises: dressed as in the building (stickman/StickMan.tsx)
    // the two who argue (a top hat and a woolly hat), and the guests of the house-warming
    quarrel: [
        { color: "#b3262b", face: FACES.arguing, mood: "arguing", head: <HeadGear gear="top" /> },
        { color: "#243b73", face: FACES.arguing, mood: "arguing", head: <HeadGear gear="beanie" /> }
    ],
    party: [0, 1, 2].map(() => ({ color: "#d81b8a", face: FACES.chatting, head: <PartyHat /> })),
    dogwalker: [
        {
            color: "#7a8f3b",
            face: FACES.calm,
            head: (
                <>
                    <HeadGear gear="bucket" />
                    <DogPet>
                        <b />
                        <s />
                    </DogPet>
                </>
            )
        }
    ],
    // the moment he lets one go: the face 😳 and the green cloud behind him, as in the building
    // the two who are telling each other a joke (the end of it: both laugh)
    joke: [
        { color: "#d4793a", face: FACES.laughing },
        { color: GUEST, face: FACES.laughing }
    ],
    // the guest with a cold: nothing but the face (the sneeze) says it
    sniffle: [{ color: "#6f8fa8", face: FACES.sneezing }],
    gas: [{ color: "#7d7b5a", face: FACES.toot, cloud: true }],
    headphones: [{ color: "#6b3fa0", face: FACES.calm, head: (
        <>
            <Headphones />
            <MusicNotes>
                <span>♪</span>
                <span>♫</span>
            </MusicNotes>
        </>
    ) }],
    nightshift: [{ color: "#2c4f86", face: FACES.calm, head: (
        <>
            <Headlamp />
            <Thermos />
        </>
    ) }],
    shopper: [{ color: "#c98a2b", face: FACES.calm, head: (
        <>
            <ShoppingBags />
            <HeadGear gear="sun" />
        </>
    ) }],
    courier: [{ color: "#7a4b24", face: FACES.calm, head: (
        <>
            <ParcelBox />
            <FlatCap tone={2} />
        </>
    ) }]
};

export const hasPortrait = (id: string): boolean => !!FIGURES[id];

const Person = ({ f }: { f: Figure }) => (
    <div
        style={{
            position: "relative",
            width: 10,
            height: 35,
            // room on the right for the cable and the socket
            margin: f.charging ? "0 26px 0 9px" : "0 9px",
            transform: f.small ? "scale(0.75)" : undefined,
            transformOrigin: "bottom center"
        }}
    >
        {f.gear ? <Gear kind={f.gear} /> : null}
        {f.cloud ? <FartCloud still><b /><b /><b /></FartCloud> : null}
        {f.charging ? (
            <>
                <ChargePhone>
                    <i />
                </ChargePhone>
                <Socket style={{ left: 24, right: "auto", bottom: 4 }} />
            </>
        ) : null}
        {f.bar ? (
            <div style={{ position: "absolute", left: -4, top: -8 }}>
                <PatienceBox>
                    <PatienceBar nearEnd={false} style={{ width: "70%", background: "#5cc47a" }} />
                    <Cheers style={{ color: "#ff6fa5" }}>2</Cheers>
                </PatienceBox>
            </div>
        ) : null}
        {f.mood && EXTRAS[f.mood] ? <span style={{ position: "absolute", top: -15, left: 1, fontSize: 11, lineHeight: 1 }}>{EXTRAS[f.mood]}</span> : null}
        <StickManStyled color={f.color}>
            <StickManHead>
                <Attrs k={f.attr} />
                {f.head}
                {f.phone ? (
                    <>
                        <span style={{ display: "inline-block", transform: "rotate(24deg)", transformOrigin: "50% 100%" }}>{f.face}</span>
                        <PhoneHeld left={false} />
                    </>
                ) : (
                    f.face
                )}
            </StickManHead>
        </StickManStyled>
    </div>
);

/** `known` false: only the dark outline of the person ("not met yet") */
export const Portrait: React.FC<{ id: string; known: boolean }> = ({ id, known }) => {
    const people = FIGURES[id];
    if (!people) {
        return null;
    }
    return (
        <div
            aria-hidden
            style={{
                height: 112,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                padding: "0 0 6px",
                marginBottom: 8,
                borderRadius: 8,
                background: "rgba(255, 255, 255, 0.035)",
                borderBottom: "2px solid rgba(255, 255, 255, 0.08)",
                color: INK,
                filter: known ? "none" : "brightness(0) opacity(0.5)",
                overflow: "hidden"
            }}
        >
            <div style={{ display: "flex", alignItems: "flex-end", transform: `scale(${people.length > 2 ? 1.5 : 2})`, transformOrigin: "bottom center" }}>
                {people.map((f, i) => (
                    <Person key={i} f={f} />
                ))}
            </div>
        </div>
    );
};
