import React from "react";
import styled, { css } from "styled-components";
import { EGG_COLOR, EggLook } from "../egg/EggLook";
import { keyframes } from "../../style_mixin/keyframes";
import { FACES, EXTRAS } from "../stickman/StickMan";
import { INK } from "../../layout";
import { floorColor } from "../../style_mixin";
import { lively } from "../stickman/sayOrder";
import { Attrs } from "../stickman/Attrs";
import { ChargePhone, Socket, StickManStyled, StickManHead, Gear, PhoneHeld, PatienceBox, PatienceBar, Cheers, FartCloud, PartyHat, HeadGear, DogPet, Woof, Headphones, MusicNotes, Thermos, ThermosHolder, ShoppingBags, ParcelBox, FlatCap, PaintKit, Hat } from "../stickman/StickManStyled";
import { BucketHand, CanKit, MopKit } from "../floor/scenes";
import { PizzaBoxes, Helmet, Bike, Pajamas, NightCap, PlumberKit, PlumberCap, HandArm, Overalls, CatPet, catImg } from "../stickman/NewLooks";
import { t } from "../../i18n";

// A still portrait of a kind of guest for the catalog card. The body, the face and the gear are the building's own pieces, and what makes the
// character recognisable (hat, glasses, flag, lollipop, ...) comes from the same table as in the building (stickman/Attrs.tsx): the portrait,
// the animation next to it and the game cannot differ.

type Figure = { cloud?: boolean; color: string; face: string; gear?: string; attr?: string; phone?: boolean; nod?: boolean; laugh?: boolean; mirror?: boolean; sneezy?: boolean; yawny?: boolean; move?: string; charging?: boolean; small?: boolean; bar?: boolean; mood?: string; head?: React.ReactNode; body?: React.ReactNode };

// every portrait moves a little, in a way of its own (the whole figure; the head has its own nodding and laughing in StickManStyled)
const kfSway = keyframes`
    0%, 100% { transform: rotate(-3deg); }
    50% { transform: rotate(3deg); }
`;
const kfHop = keyframes`
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-4px); }
`;
const kfRun = keyframes`
    0%, 100% { transform: translateY(0) rotate(4deg); }
    50% { transform: translateY(-2px) rotate(-1deg); }
`;
const kfRoll = keyframes`
    0%, 100% { transform: translateX(-3px); }
    50% { transform: translateX(3px); }
`;
const kfShake = keyframes`
    0%, 100% { transform: translateX(-1px) rotate(-2deg); }
    50% { transform: translateX(1px) rotate(2deg); }
`;
const kfWobble = keyframes`
    0%, 100% { transform: rotate(-9deg); }
    50% { transform: rotate(9deg); }
`;
const kfSneeze = keyframes`
    0%, 62%, 100% { transform: rotate(0); }
    70% { transform: rotate(-6deg); }
    80% { transform: rotate(10deg) translateY(1px); }
    90% { transform: rotate(2deg); }
`;
const kfSlump = keyframes`
    0%, 100% { transform: rotate(0) translateY(0); }
    50% { transform: rotate(5deg) translateY(1px); }
`;
const kfDance = keyframes`
    0%, 100% { transform: translateY(0) rotate(-6deg); }
    50% { transform: translateY(-3px) rotate(6deg); }
`;
const kfPush = keyframes`
    0%, 100% { transform: translateX(0) rotate(0); }
    50% { transform: translateX(1.5px) rotate(2deg); }
`;
// the sniffler: a normal face, then the sneeze, then the normal face again (in step with the head jerk of kfSneeze)
const kfFaceCalm = keyframes`
    0%, 66%, 94%, 100% { opacity: 1; }
    68%, 92% { opacity: 0; }
`;
const kfFaceSneeze = keyframes`
    0%, 66%, 94%, 100% { opacity: 0; }
    68%, 92% { opacity: 1; }
`;
const SneezeFace = styled.span`
    position: relative;
    display: inline-block;
    i {
        font-style: normal;
        animation: ${kfFaceCalm} 3s ease-in-out infinite;
    }
    b {
        font-weight: normal;
        position: absolute;
        left: 0;
        top: 0;
        animation: ${kfFaceSneeze} 3s ease-in-out infinite;
    }
`;
// the head of the sniffler on the same 3 s cycle as the face: it swells until the face changes (68 %), then shrinks, bounces and settles
const kfHeadSneezeCycle = keyframes`
    0%, 40% { transform: scale(1); }
    66%, 68% { transform: scale(1.8); }
    74% { transform: scale(0.78); }
    82% { transform: scale(1.15); }
    92%, 100% { transform: scale(1); }
`;
const SneezeHead = styled(StickManHead)`
    > [data-head] {
        animation: ${kfHeadSneezeCycle} 3s ease-in-out infinite;
        transform-origin: 50% 100%;
    }
`;
const MOVES: { [k: string]: ReturnType<typeof css> } = {
    push: css`animation: ${kfPush} 1.8s ease-in-out infinite;`,
    sway: css`animation: ${kfSway} 2.4s ease-in-out infinite;`,
    slow: css`animation: ${kfSway} 3.6s ease-in-out infinite;`,
    hop: css`animation: ${kfHop} 0.55s ease-in-out infinite;`,
    run: css`animation: ${kfRun} 0.26s ease-in-out infinite;`,
    roll: css`animation: ${kfRoll} 2.6s ease-in-out infinite;`,
    shake: css`animation: ${kfShake} 0.22s ease-in-out infinite;`,
    wobble: css`animation: ${kfWobble} 1.1s ease-in-out infinite;`,
    sneeze: css`animation: ${kfSneeze} 3s ease-in-out infinite;`,
    slump: css`animation: ${kfSlump} 2.8s ease-in-out infinite;`,
    dance: css`animation: ${kfDance} 0.6s ease-in-out infinite;`
};
// seconds of one cycle per move: a group never moves in step (every figure gets its own multiple of it)
const MOVE_BASE: { [k: string]: number } = { sway: 2.4, slow: 3.6, hop: 0.55, run: 0.26, roll: 2.6, shake: 0.22, push: 1.8, wobble: 1.1, sneeze: 3, slump: 2.8, dance: 0.6, "": 1 };
const Mover = styled.div<{ mv?: string }>`
    position: relative;
    width: 100%;
    height: 100%;
    transform-origin: bottom center;
    ${props => (props.mv ? MOVES[props.mv] : "")}
`;

// the watering can is hidden in the lobby until the gardener lifts it: the portrait always shows it
const StillCan = styled(CanKit)`
    opacity: 1;
    animation: none;
`;

const GUEST = "#3f7fb7";
// the behaviours are done by ordinary guests: the body keeps the color of a floor, never a color of its own
const OTHER = lively(floorColor({ numberOfFloors: 7, floorNumber: 3 }));
const FIGURES: { [id: string]: Figure[] } = {
    guest: [{ move: "sway", color: GUEST, face: FACES.calm, bar: true }],
    // the two of the easter egg: photographs for faces (egg/EggLook.tsx)
    egg1: [{ move: "sway", color: EGG_COLOR[1], face: "", head: <EggLook who={1} /> }],
    egg2: [{ move: "sway", color: EGG_COLOR[2], face: "", head: <EggLook who={2} /> }],
    egg3: [{ move: "sway", color: EGG_COLOR[3], face: "", head: <EggLook who={3} /> }],
    vip: [{ move: "slow", color: "#3d4352", face: FACES.calm, attr: "vip" }],
    late: [{ move: "run", color: GUEST, face: FACES.rushing, mood: "rushing", attr: "late" }],
    wheelchair: [{ move: "slow", color: GUEST, face: FACES.calm, gear: "wheelchair" }],
    stroller: [{ color: "#b0587a", face: FACES.calm, gear: "stroller" }],
    cart: [{ move: "push", color: "#5d8a4a", face: FACES.working, gear: "cart" }],
    kid: [{ move: "hop", color: "#d4793a", face: FACES.playful, small: true, gear: "kid", attr: "kid" }],
    tech: [{ move: "sway", color: "#e8791c", face: FACES.calm, gear: "tech", attr: "tech" }],
    santa: [{ move: "sway", color: "#c8202a", face: FACES.happy, gear: "santa", attr: "santa" }],
    elder: [{ move: "slump", color: "#7b6a8f", face: FACES.calm, gear: "elder", attr: "elder" }],
    tour: [
        { move: "slow", color: "#2f8f9d", face: FACES.chatting, attr: "tourlead" },
        { move: "sway", color: "#2f8f9d", face: FACES.chatting, attr: "tour" },
        { move: "hop", color: "#2f8f9d", face: FACES.chatting, attr: "tour" },
        { move: "slump", color: "#2f8f9d", face: FACES.chatting, attr: "tour" }
    ],
    phone: [{ move: "sway", color: GUEST, face: FACES.phone, phone: true }],
    // the phone hangs on its cable from the wall outlet: not somebody on the phone, somebody whose battery is flat
    charger: [{ color: GUEST, face: FACES.calm, charging: true }],
    delegation: ["slow", "sway", "slump"].map(mv => ({ move: mv, color: "#3d4352", face: FACES.calm, attr: "vip" })),
    bowler: [{ move: "slow", color: "#2b2b30", face: FACES.unamused, attr: "inspector", head: <HeadGear gear="bowler" /> }],
    // the face after the jump, with the stars over the head (the best-known moment of the jumper)
    railing: [{ move: "wobble", color: lively(floorColor({ numberOfFloors: 7, floorNumber: 0 })), face: FACES.dizzy, mood: "dizzy", attr: "hop" }],
    // the guests of the little surprises: dressed as in the building (stickman/StickMan.tsx)
    // the two who argue (a top hat and a knit hat), and the guests of the house-warming
    quarrel: [
        { move: "shake", color: GUEST, face: FACES.arguing, mood: "arguing", head: <HeadGear gear="top" /> },
        { move: "wobble", color: OTHER, face: FACES.arguing, mood: "arguing", head: <HeadGear gear="beanie" /> }
    ],
    party: ["dance", "hop", "sway"].map(mv => ({ move: mv, color: "#d81b8a", face: FACES.chatting, head: <PartyHat /> })),
    dogwalker: [
        {
            move: "sway", color: "#7a8f3b",
            face: FACES.calm,
            head: (
                <>
                    <HeadGear gear="bucket" />
                    <DogPet>
                        <s />
                    </DogPet>
                </>
            )
        }
    ],
    // the moment he lets one go: the face 😳 and the green cloud behind him, as in the building
    // the two who are telling each other a joke (the end of it: both laugh)
    joke: [
        { move: "sway", color: OTHER, face: FACES.laughing },
        { move: "slump", color: GUEST, face: FACES.laughing, mirror: true }
    ],
    // the two neighbors who are having a little talk: friendly faces, no laughing
    chat: [
        { move: "sway", color: OTHER, face: FACES.chatting },
        { move: "slump", color: GUEST, face: FACES.chatting, mirror: true }
    ],
    // the guest with a cold: nothing but the face (the sneeze) says it
    sniffle: [{ move: "sneeze", color: GUEST, face: FACES.sneezing, sneezy: true }],
    gas: [{ color: GUEST, face: FACES.toot, cloud: true }],
    headphones: [{ move: "sway", color: GUEST, face: FACES.calm, nod: true, head: (
        <>
            <Headphones />
            <MusicNotes>
                <span>♪</span>
                <span>♫</span>
            </MusicNotes>
        </>
    ) }],
    // the people of the little scenes of the building: the same pieces as in the lobby (floor/scenes.tsx)
    window: [
        { move: "sway", color: GUEST, face: FACES.calm },
        { move: "slow", color: "#2b2b30", face: FACES.unamused, head: <HeadGear gear="bowler" /> }
    ],
    painter: [{ move: "sway", color: "#f2f2f2", face: FACES.calm, head: (
        <>
            <HeadGear gear="paper" />
            <PaintKit />
        </>
    ) }],
    mop: [{ move: "sway", color: "#2f8f9d", face: FACES.calm, head: (
        <>
            <FlatCap tone={3} />
            <MopKit />
            <BucketHand s={0} />
        </>
    ) }],
    plant: [{ move: "sway", color: "#6a8f3a", face: FACES.calm, head: (
        <>
            <HeadGear gear="sun" />
            <StillCan s={0} />
        </>
    ) }],
    nightshift: [{ move: "slump", color: "#2c4f86", face: FACES.yawning, yawny: true, body: <ThermosHolder><Thermos /></ThermosHolder> }],
    shopper: [{ move: "sway", color: "#3a7bbf", face: FACES.calm, head: (
        <>
            <ShoppingBags />
            <HeadGear gear="sun" />
        </>
    ) }],
    courier: [{ move: "run", color: "#7a4b24", face: FACES.calm, head: (
        <>
            <ParcelBox />
            <FlatCap tone={2} />
        </>
    ) }],
    // the new characters (SCENES_PLAN.md), with the same pieces as in the building (stickman/NewLooks.tsx)
    pizza: [{ move: "run", color: "#c62828", face: FACES.calm, head: (
        <>
            <FlatCap tone={0} />
            <PizzaBoxes data-v={2} />
        </>
    ) }],
    hands: [
        { move: "sway", color: GUEST, face: FACES.chatting, head: <HandArm data-to="right" /> },
        { move: "sway", color: OTHER, face: FACES.chatting, head: <HandArm data-to="left" /> }
    ],
    sleeper: [{ move: "wobble", color: "#4f5dff", face: FACES.sleepwalk, mood: "sleepwalk", head: (
        <>
            <NightCap data-v={0} style={{ ["--pj" as any]: "#4f5dff" } as React.CSSProperties} />
            <Pajamas data-v={0} style={{ ["--pj" as any]: "#4f5dff" } as React.CSSProperties} />
        </>
    ) }],
    cyclist: [{ move: "sway", color: "#cddc39", face: FACES.calm, head: (
        <>
            <Helmet data-v={0} />
            <Bike data-v={1}>
                <b />
                <s />
            </Bike>
        </>
    ) }],
    // the regular of the building with her cat in her arms (the trace of the cat series; the purr of the sounds tab)
    catlady: [{ move: "slump", color: "#8e6fa8", face: FACES.calm, gear: "elder", attr: "elder", head: (
        <CatPet data-v={0} data-arms="">
            <img src={catImg(0)} alt="" draggable={false} />
        </CatPet>
    ) }],
    leak: [{ move: "sway", color: "#d32f2f", face: FACES.calm, head: (
        <>
            <Overalls />
            <PlumberCap />
            <PlumberKit />
        </>
    ) }]
};

// the moment (seconds into the loop) a still tile shows, where the loop is long: the sniffler with the head big and the face of the sneeze,
// the night shift with his mouth wide open
const STILL_AT: { [id: string]: number } = { sniffle: 2.1, nightshift: 1.2 };

export const hasPortrait = (id: string): boolean => !!FIGURES[id];

const Person = ({ f, idx, still }: { f: Figure; idx: number; still?: boolean }) => {
    const HeadTag = f.sneezy ? SneezeHead : StickManHead;
    return (
    <div
        style={{
            position: "relative",
            width: 10,
            height: 35,
            isolation: "isolate", // the cloud behind the body stays in front of the tile
            // room on the right for the cable and the socket
            margin: f.charging ? "0 26px 0 9px" : "0 9px",
            transform: f.small ? "scale(0.75)" : undefined,
            transformOrigin: "bottom center"
        }}
    >
        <Mover mv={f.move} style={{ animationDelay: `${-0.37 * idx}s`, animationDuration: `${[1, 1.31, 0.83, 1.17][idx % 4] * MOVE_BASE[f.move || ""]}s` }}>
        {f.gear ? <Gear kind={f.gear} /> : null}
        {f.cloud ? <FartCloud loop={!still} still={still}><b /><b /><b /></FartCloud> : null}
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
            <HeadTag nod={f.nod} laugh={f.face === FACES.laughing} yawn={f.yawny}>
                <Attrs k={f.attr} />
                {f.head}
                {f.phone ? (
                    <>
                        <span style={{ display: "inline-block", transform: "rotate(24deg)", transformOrigin: "50% 100%" }}>{f.face}</span>
                        <PhoneHeld left={false} />
                    </>
                ) : (
                    f.sneezy ? <SneezeFace><i>{FACES.calm}</i><b>{f.face}</b></SneezeFace> : f.mirror ? <span style={{ display: "inline-block", transform: "scaleX(-1)" }}>{f.face}</span> : f.face
                )}
            </HeadTag>
            {f.body}
        </StickManStyled>
        </Mover>
    </div>
    );
};

export const StillStyle: React.FC = () => <style>{".pstill * { animation-play-state: paused !important; animation-delay: var(--still, 0s) !important; }"}</style>;

/** `known` false: only the dark outline of the person ("not met yet") */
/** `compact`: a small bare figure (a tile of the sounds tab), without the card behind it */
export const Portrait: React.FC<{ id: string; known: boolean; compact?: boolean }> = ({ id, known, compact }) => {
    // a tile of the sounds tab does not move: every animation is held on one frame (STILL_AT: the moment of the loop that says most), and the
    // dog is caught in mid-bark
    const still = !!compact;
    const people = still && id === "dogwalker" ? [{ ...FIGURES[id][0], head: (<><HeadGear gear="bucket" /><DogPet barking><s /><Woof>{t("Woof!")}</Woof></DogPet></>) }] : FIGURES[id];
    if (!people) {
        return null;
    }
    return (
        <div
            aria-hidden
            className={still ? "pstill" : undefined}
            style={{
                height: compact ? 58 : 112,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                padding: compact ? 0 : "0 0 6px",
                marginBottom: compact ? 0 : 8,
                borderRadius: 8,
                background: compact ? "none" : "rgba(255, 255, 255, 0.035)",
                borderBottom: compact ? "none" : "2px solid rgba(255, 255, 255, 0.08)",
                color: INK,
                ...(still ? ({ "--still": `-${STILL_AT[id] || 0}s` } as React.CSSProperties) : {}),
                filter: known ? "none" : "brightness(0) opacity(0.5)",
                overflow: compact ? "visible" : "hidden"
            }}
        >
            <div style={{ display: "flex", alignItems: "flex-end", transform: `scale(${(people.length > 2 ? 1.5 : 2) * (compact ? 0.62 : 1)})`, transformOrigin: "bottom center" }}>
                {people.map((f, i) => (
                    <Person key={i} f={f} idx={i} still={still} />
                ))}
            </div>
        </div>
    );
};
