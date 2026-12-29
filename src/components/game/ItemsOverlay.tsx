import React, { useEffect, useRef } from "react";
import styled from "styled-components";
import { PAGE, PANEL } from "../../layers";
import { INK } from "../../layout";
import { floorColor } from "../../style_mixin";
import { IconBtn } from "../ui";
import { Card, Small } from "./GameStyled";
import { Popup } from "./Popup";
import { T, SP, FS, R } from "./theme";
import { StillStyle } from "./CatalogPortrait";
import { FACES } from "../stickman/StickMan";
import { ATTRS } from "../stickman/Attrs";
import { ACCESSORY_COLORS, Backpack, Badge, Satchel, ShoulderBag, Suitcase, tint, Umbrella } from "../stickman/Carry";
import { ChargePhone, CleanerKit, Cup, DogPet, Gear, PaintKit, ParcelBox, PhoneHeld, ShoppingBags, Socket, StickManHead, StickManStyled, Thermos, ThermosHolder } from "../stickman/StickManStyled";
import { Bike, BikeFront, CatPet, catImg, PizzaBoxes, PlumberKit } from "../stickman/NewLooks";
import { BucketHand, CanKit, FloorBucket, Ladder, MopKit, Plant, WetPaint, WetSign } from "../floor/scenes";
import { Decor, HallDisplay, HALL_DISPLAY_W, HallLamp, HoldSign, SkyWindow, Speaker, Utility } from "../floor/FloorStyled";
import { FuseBoxArt } from "../floor/FuseBox";
import { Bucket, Note } from "../floor/Happenings";
import { WallThing } from "../floor/WallWear";
import { ButtonPanel, Buzzer, CabLight, OutOfService } from "../car/CarStyled";
import { XmasTree } from "../xmas/Xmas";

// ALL THE THINGS OF THE GAME, NUMBERED (development only, opened from the test lab): "number 23 does not look like anything" is enough to say which one to fix.
// Everything is the game's own piece, held still: what is wrong here is wrong in the game. No clothes and nothing worn on the head.
// THE NUMBERS NEVER CHANGE: a new thing takes the next free number of its section, the number of a removed one is not used again.

/** the part of the picture that is shown: left, top, width, height (px of the game) */
type Crop = [number, number, number, number];
type PersonItem = {
    n: number;
    name: string;
    who: string;
    crop: Crop; // of the thing alone
    far?: Crop; // of the thing on its owner, when it does not fit the usual one
    color?: string; // the clothes of the owner
    small?: boolean; // a kid
    head?: React.ReactNode; // the piece, in the box of the head / under the head / beside the person: where the game draws it
    body?: React.ReactNode;
    gear?: React.ReactNode;
};
type PlaceItem = { n: number; name: string; where: string; size: [number, number]; crop?: Crop; art: React.ReactNode };

const WALL = floorColor({ numberOfFloors: 7, floorNumber: 3 });
const GUEST = "#3f7fb7";
const c = ACCESSORY_COLORS;

/** one of the emoji a character holds, from the table the game draws it from (Attrs.tsx) */
const prop = (who: string, i = 0) => {
    const p = ATTRS[who].props[i];
    return (
        <span data-prop="1" style={{ position: "absolute", left: p.l, top: p.t, fontSize: p.s || 10, lineHeight: 1, transform: p.r ? `rotate(${p.r}deg)` : undefined }}>
            {p.e}
        </span>
    );
};
const parts = (
    <>
        <b />
        <s />
    </>
);
const cat = <img src={catImg(0)} alt="" draggable={false} />;

// the crops are in the box of the person: the body is 0..10 across, the head 0..12 down, the feet at 37
const PEOPLE_ITEMS: PersonItem[] = [
    { n: 1, name: "Backpack", who: "Ordinary guest (7 colors)", crop: [-4, 12, 14, 13], head: <Backpack data-d={1} style={tint(c[0])} /> },
    { n: 2, name: "Shoulder bag", who: "Ordinary guest (7 colors)", crop: [-4, 12, 20, 22], head: <ShoulderBag data-d={1} style={tint(c[1])} /> },
    { n: 3, name: "Satchel, held in the hand", who: "Ordinary guest (7 colors)", crop: [6, 19, 14, 13], head: <Satchel data-d={1} style={tint(c[2])} /> },
    { n: 4, name: "Rolling suitcase", who: "Ordinary guest (7 colors)", crop: [7, 15, 15, 24], head: <Suitcase data-d={1} style={tint(c[3])} /> },
    { n: 5, name: "Badge on a lanyard", who: "Ordinary guest (7 colors)", crop: [-1, 9, 12, 14], head: <Badge c={c[4]} /> },
    { n: 6, name: "Closed umbrella", who: "Ordinary guest in the rain (7 colors)", crop: [5, 12, 22, 27], head: <Umbrella data-d={1} style={tint(c[0])} /> },
    { n: 7, name: "Briefcase", who: "VIP, delegation, latecomer", crop: [1, 15, 18, 18], color: "#3d4352", head: prop("vip") },
    { n: 8, name: "Phone in the hand", who: "Guest looking at the phone", crop: [3, 10, 15, 17], head: <PhoneHeld left={false} /> },
    {
        n: 9,
        name: "Phone on a charging cable",
        who: "Guest charging at the wall socket",
        crop: [6, 12, 26, 25],
        far: [-10, -12, 46, 50],
        gear: (
            <>
                <ChargePhone>
                    <i />
                </ChargePhone>
                <Socket style={{ left: 24, right: "auto", bottom: 4 }} />
            </>
        )
    },
    { n: 10, name: "Coffee cup", who: "Guest on a coffee break", crop: [5, 0, 16, 14], head: <Cup /> },
    { n: 11, name: "Thermos", who: "Night shift", crop: [5, 15, 14, 17], color: "#2c4f86", body: <ThermosHolder><Thermos /></ThermosHolder> },
    { n: 12, name: "Shopping bags (two)", who: "Shopper", crop: [-2, 14, 18, 17], color: "#3a7bbf", head: <ShoppingBags /> },
    { n: 13, name: "Parcel", who: "Courier", crop: [-5, 13, 20, 18], color: "#7a4b24", head: <ParcelBox /> },
    { n: 14, name: "Pizza boxes (1 to 3)", who: "Pizza man", crop: [-7, 7, 22, 17], color: "#c62828", head: <PizzaBoxes data-v={3} /> },
    { n: 15, name: "Can of a drink on the pizza box", who: "Pizza man, now and then", crop: [-7, 9, 22, 15], color: "#c62828", head: <PizzaBoxes data-v={1} data-can=""><b /></PizzaBoxes> },
    { n: 16, name: "Paint bucket", who: "Railing painter", crop: [-9, 17, 13, 16], color: "#f2f2f2", head: <PaintKit /> },
    { n: 17, name: "Paint brush", who: "Railing painter", crop: [8, 14, 15, 20], color: "#f2f2f2", head: <PaintKit /> },
    { n: 18, name: "Mop, in the elevator", who: "Cleaner riding down", crop: [5, 13, 15, 26], color: "#2f8f9d", head: <CleanerKit /> },
    { n: 19, name: "Water bucket, in the elevator", who: "Cleaner riding down", crop: [-9, 20, 12, 16], color: "#2f8f9d", head: <CleanerKit /> },
    { n: 20, name: "Mop, at work", who: "Cleaner in the lobby", crop: [3, 13, 18, 26], color: "#2f8f9d", head: <MopKit style={{ animation: "none" }} /> },
    { n: 21, name: "Water bucket, in the hand", who: "Cleaner in the lobby", crop: [-8, 20, 14, 15], color: "#2f8f9d", head: <BucketHand s={0} /> },
    { n: 22, name: "Watering can", who: "Gardener", crop: [-1, 17, 21, 12], color: "#6a8f3a", head: <CanKit s={0} style={{ opacity: 1, animation: "none" }} /> },
    { n: 23, name: "Plumber's toolbox", who: "Plumber", crop: [-10, 19, 15, 13], color: "#d32f2f", head: <PlumberKit /> },
    { n: 24, name: "Plumber's wrench", who: "Plumber", crop: [8, 12, 14, 20], color: "#d32f2f", head: <PlumberKit /> },
    { n: 25, name: "Engineer's wrench", who: "Engineer", crop: [-16, 13, 18, 18], color: "#e8791c", head: prop("tech") },
    { n: 26, name: "Engineer's toolbox", who: "Engineer", crop: [7, 21, 17, 15], color: "#e8791c", gear: <Gear kind="tech" /> },
    { n: 27, name: "Camera", who: "Flat buyers on a tour", crop: [0, 14, 18, 17], color: "#2f8f9d", head: prop("tour") },
    { n: 28, name: "Clipboard", who: "Real estate agent", crop: [0, 12, 18, 18], color: "#2f8f9d", head: prop("tourlead") },
    { n: 29, name: "Key", who: "Real estate agent", crop: [-15, 10, 17, 17], color: "#2f8f9d", head: prop("tourlead", 1) },
    { n: 30, name: "Notebook", who: "Man in the bowler hat", crop: [0, 13, 18, 17], color: "#2b2b30", head: prop("inspector") },
    { n: 31, name: "Sack of presents", who: "Santa Claus", crop: [-14, 4, 21, 26], color: "#c8202a", gear: <Gear kind="santa" /> },
    { n: 32, name: "Walking stick", who: "Elderly guest, cat lady", crop: [5, 16, 13, 22], color: "#7b6a8f", gear: <Gear kind="elder" /> },
    { n: 33, name: "Balloon", who: "Kid", crop: [0, -31, 30, 30], far: [-22, -31, 62, 70], color: "#d4793a", small: true, gear: <Gear kind="kid" /> },
    { n: 34, name: "Wheelchair", who: "Guest in a wheelchair", crop: [-8, 12, 28, 27], gear: <Gear kind="wheelchair" /> },
    { n: 35, name: "Stroller", who: "Parent", crop: [4, 14, 22, 25], color: "#b0587a", gear: <Gear kind="stroller" /> },
    { n: 36, name: "Cart with a box", who: "Guest with a cart", crop: [6, 16, 24, 24], color: "#5d8a4a", gear: <Gear kind="cart" /> },
    { n: 37, name: "Bike, from the side", who: "Cyclist (5 colors)", crop: [-20, 6, 50, 33], far: [-20, -10, 50, 50], color: "#cddc39", head: <Bike data-v={1}>{parts}</Bike> },
    { n: 38, name: "Bike, from the front", who: "Cyclist in the cabin (5 colors)", crop: [-14, 8, 22, 31], color: "#cddc39", head: <BikeFront data-v={1}>{parts}</BikeFront> },
    { n: 39, name: "Dog on a leash", who: "Dog walker", crop: [7, 12, 30, 28], far: [-8, -10, 46, 50], color: "#7a8f3b", head: <DogPet><s /></DogPet> },
    { n: 40, name: "Cat at the feet", who: "A guest the lost cat walks with (4 coats)", crop: [3, 10, 38, 34], far: [-8, -8, 50, 52], head: <CatPet data-v={0}>{cat}</CatPet> },
    { n: 41, name: "Cat in the arms", who: "Cat lady (4 coats)", crop: [-11, 3, 30, 30], color: "#8e6fa8", head: <CatPet data-v={0} data-arms="">{cat}</CatPet> }
];

const PLANTS = ["Leafy bush", "Ficus", "Cactus", "Flowers", "Snake plant", "Small palm", "Succulent"];
const SOCKETS = ["cream", "white, round holes", "dark bakelite", "gray metal", "round", "double", "with an earth pin"];
const mid = { left: "50%" };
const PLACE_ITEMS: PlaceItem[] = [
    ...PLANTS.map((name, i) => ({ n: 101 + i, name, where: "Potted plant in a lobby", size: [24, 32] as [number, number], art: <Plant model={i} watered={0} style={mid} /> })),
    ...SOCKETS.map((name, i) => ({ n: 108 + i, name: "Wall socket: " + name, where: "On the wall of a lobby", size: [16, 21] as [number, number], art: <Socket data-v={i} style={{ left: 4, right: "auto" }} /> })),
    { n: 115, name: "Ceiling lamp", where: "Every lobby", size: [22, 18], art: <HallLamp at={50} style={{ background: "#ffd98a" }} /> },
    { n: 116, name: "Window", where: "Lobbies (7 looks)", size: [36, 40], art: <SkyWindow at={50} style={{ bottom: 5 }} /> },
    { n: 117, name: "Fuse box", where: "Ground floor, by the stairs", size: [24, 28], art: <div style={{ position: "absolute", left: 4, top: 4, width: 16, height: 20 }}><FuseBoxArt /></div> },
    { n: 118, name: "Fire extinguisher", where: "On the wall of some floors", size: [100, 60], crop: [0, 26, 30, 34], art: <WallThing kind="extinguisher" /> },
    { n: 119, name: "Notice board", where: "On the wall of some floors", size: [100, 60], crop: [4, 12, 40, 34], art: <WallThing kind="board" /> },
    { n: 120, name: "\"Lost cat\" note", where: "Pinned up by the cat lady", size: [24, 24], art: <Note style={{ ...mid, bottom: 5, animation: "none" }}>LOST CAT</Note> },
    { n: 121, name: "Wet floor sign", where: "After the cleaner", size: [18, 20], art: <WetSign s={0} style={mid} /> },
    { n: 122, name: "Wet paint sign", where: "By the stairs, after the painter", size: [33, 23], art: <WetPaint style={{ left: 4, bottom: 5 }}>Wet paint</WetPaint> },
    { n: 123, name: "Ladder", where: "Under a lamp that is being changed", size: [30, 60], art: <Ladder style={{ ...mid, animation: "none" }} /> },
    { n: 124, name: "Cleaner's bucket on the floor", where: "While the cleaner mops", size: [18, 17], art: <FloorBucket s={1} style={{ left: 4, animation: "none", opacity: 1 }} /> },
    { n: 125, name: "Plumber's bucket", where: "Under a leak", size: [18, 17], art: <Bucket style={mid} /> },
    { n: 126, name: "\"Hold the door\" plaque", where: "Upgrade: polite riders", size: [22, 19], art: <HoldSign style={{ right: 4, top: 4 }}>✋</HoldSign> },
    {
        n: 127,
        name: "Hall indicator",
        where: "Upgrade: arrival time, floor, direction",
        size: [61, 17],
        art: (
            <HallDisplay style={{ top: 4, width: HALL_DISPLAY_W[3] }}>
                <b>12s</b>
                <b>▲3</b>
                <u>
                    <s className="on" />
                    <s className="dn" />
                </u>
            </HallDisplay>
        )
    },
    { n: 128, name: "Music speaker", where: "Upgrade: elevator music", size: [20, 14], art: <Speaker style={{ left: 4, top: 4 }} /> },
    {
        n: 129,
        name: "Coffee machine on a table",
        where: "Upgrade: coffee corner",
        size: [28, 32],
        art: (
            <Decor style={{ right: 4 }}>
                <span>
                    <b>
                        <em />
                    </b>
                    <u />
                </span>
            </Decor>
        )
    },
    { n: 130, name: "Bench", where: "Upgrade: coffee corner", size: [24, 16], art: <Decor style={{ right: 4, bottom: 5 }}><i /></Decor> },
    { n: 131, name: "Service closet", where: "Upgrade: maintenance contract", size: [23, 34], art: <Utility style={{ left: 4 }}><b><u /></b></Utility> },
    { n: 132, name: "Dispatcher's pager", where: "Upgrade: dispatcher", size: [32, 28], art: <Utility style={{ left: 4 }}><kbd><span>📟</span></kbd></Utility> },
    { n: 133, name: "VIP key plate", where: "Upgrade: VIP service key", size: [21, 24], art: <Utility style={{ left: 4 }}><i /></Utility> },
    { n: 134, name: "Car lamps (group control)", where: "Upgrade: group control", size: [34, 19], art: <Utility style={{ left: 4, bottom: 4 }}><s><span /><span className="p" /><span className="x" /></s></Utility> },
    { n: 135, name: "Cabin lamp", where: "Inside every car", size: [40, 18], art: <CabLight /> },
    { n: 136, name: "Cabin floor buttons", where: "Inside every car", size: [14, 14], art: <ButtonPanel>{Array.from({ length: 9 }, (_, i) => <i key={i} className={i === 4 ? "on" : ""} />)}</ButtonPanel> },
    { n: 137, name: "Overload buzzer", where: "A car with too many people", size: [22, 14], art: <Buzzer style={{ top: 5 }} /> },
    { n: 138, name: "\"Out of service\" sign", where: "A broken car", size: [44, 50], art: <OutOfService style={{ height: "100%" }}><span>OUT OF SERVICE</span></OutOfService> },
    { n: 139, name: "Christmas tree with presents", where: "Ground floor, in December", size: [54, 66], art: <XmasTree style={{ left: 3, height: 56 }} /> }
];
const SKY_ITEMS: PlaceItem[] = [["Balloon", "🎈"], ["Plane", "✈️"], ["Flying saucer", "🛸"]].map(([name, e], i) => ({
    n: 201 + i,
    name,
    where: "Over the building",
    size: [36, 36] as [number, number],
    art: <span style={{ position: "absolute", left: 0, right: 0, top: 0, fontSize: 22, lineHeight: "36px", textAlign: "center" }}>{e}</span>
}));

const VIEW_W = 136;
const VIEW_H = 150;
const Grid = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(${VIEW_W * 2 + SP[1] + SP[2] * 2 + 2}px, 1fr));
    gap: ${SP[2]}px;
    margin: ${SP[2]}px 0 ${SP[5]}px;
`;
const ItemTile = styled.div`
    padding: ${SP[2]}px;
    border: 1px solid ${T.line};
    border-radius: ${R.md}px;
    background: ${T.plate};
    font-size: ${FS.sm}px;
    line-height: 1.35;
    color: ${T.muted};
    .views {
        display: flex;
        gap: ${SP[1]}px;
        justify-content: center;
        margin-bottom: ${SP[2]}px;
    }
    .text {
        display: flex;
        align-items: center;
        gap: ${SP[3]}px;
    }
    .number {
        font-size: ${FS.display}px;
        line-height: 1;
        font-weight: 700;
        color: ${T.lamp};
        font-variant-numeric: tabular-nums;
    }
    .name {
        display: block;
        font-size: ${FS.base}px;
        color: ${T.text};
    }
`;

/** a window on the picture: the part of it that `crop` names, as big as it fits */
const View: React.FC<{ crop: Crop; size: [number, number] }> = ({ crop: [x, y, w, h], size, children }) => {
    const k = Math.min(VIEW_W / w, VIEW_H / h);
    return (
        <div style={{ position: "relative", isolation: "isolate", flex: "none", width: VIEW_W, height: VIEW_H, overflow: "hidden", borderRadius: R.sm, background: WALL, color: INK }}>
            <div
                style={{
                    position: "absolute",
                    left: (VIEW_W - w * k) / 2 - x * k,
                    top: (VIEW_H - h * k) / 2 - y * k,
                    width: size[0],
                    height: size[1],
                    transform: `scale(${k})`,
                    transformOrigin: "0 0"
                }}
            >
                {children}
            </div>
        </div>
    );
};

const PERSON_SIZE: [number, number] = [10, 35];
const FAR: Crop = [-18, -10, 46, 50];
/** the thing on its owner, or (`alone`) the same thing at the same place with nobody there */
const Owner: React.FC<{ item: PersonItem; alone?: boolean }> = ({ item, alone }) => (
    <div style={{ position: "relative", width: 10, height: 35 }}>
        {item.gear}
        {alone ? (
            <>
                <StickManHead>{item.head}</StickManHead>
                {item.body}
            </>
        ) : (
            // the kid is smaller, but not his balloon: as in the building (StickMan.tsx)
            <div style={{ transform: item.small ? "scale(0.75)" : undefined, transformOrigin: "bottom center" }}>
                <StickManStyled color={item.color || GUEST}>
                    <StickManHead>
                        {item.head}
                        {FACES.calm}
                    </StickManHead>
                    {item.body}
                </StickManStyled>
            </div>
        )}
    </div>
);

const Label: React.FC<{ n: number; name: string; note: string }> = ({ n, name, note }) => (
    <div className="text">
        <span className="number">{n}</span>
        <span>
            <b className="name">{name}</b>
            {note}
        </span>
    </div>
);
const PlaceGrid: React.FC<{ items: PlaceItem[] }> = ({ items }) => (
    <Grid>
        {items.map(it => (
            <ItemTile key={it.n} data-item={it.n}>
                <div className="views">
                    <View crop={it.crop || [0, 0, it.size[0], it.size[1]]} size={it.size}>
                        {it.art}
                    </View>
                </div>
                <Label n={it.n} name={it.name} note={it.where} />
            </ItemTile>
        ))}
    </Grid>
);

/** the window, over the whole page (Game.tsx opens it: the lab may close under it, as on a phone) */
export const ItemsOverlay: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const close = useRef(onClose);
    close.current = onClose;
    // the keys of the game (Esc, P, B, T, F) sleep while the window is open; Esc closes it
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            e.stopPropagation();
            if (e.key === "Escape") {
                close.current();
            }
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, []);
    return (
        <>
            <StillStyle />
            <Popup full openedBy="player" role="dialog" aria-modal="true" aria-label="All items" style={{ zIndex: PAGE.windowFull, padding: 0 }}>
                <Card style={{ maxWidth: "none", maxHeight: "none", height: "100%", paddingTop: 0, borderRadius: 0 }}>
                    <div style={{ position: "sticky", top: 0, zIndex: PANEL.stickyTop, display: "flex", alignItems: "center", justifyContent: "space-between", padding: `${SP[2]}px 0`, background: "rgb(23, 26, 31)" }}>
                        <h2 style={{ margin: 0 }}>All items</h2>
                        <IconBtn aria-label="Close the list of items" onClick={onClose}>
                            ✕
                        </IconBtn>
                    </div>
                    <div className="pstill" style={{ ["--sky-on" as any]: "block" } as React.CSSProperties}>
                        <h2>With the people</h2>
                        <Small>On its owner, and next to it the thing alone, enlarged. Clothes and what is worn on the head are left out.</Small>
                        <Grid>
                            {PEOPLE_ITEMS.map(it => (
                                <ItemTile key={it.n} data-item={it.n}>
                                    <div className="views">
                                        <View crop={it.far || FAR} size={PERSON_SIZE}>
                                            <Owner item={it} />
                                        </View>
                                        <View crop={it.crop} size={PERSON_SIZE}>
                                            <Owner item={it} alone />
                                        </View>
                                    </div>
                                    <Label n={it.n} name={it.name} note={it.who} />
                                </ItemTile>
                            ))}
                        </Grid>
                        <h2>In the building</h2>
                        <PlaceGrid items={PLACE_ITEMS} />
                        <h2>In the sky</h2>
                        <PlaceGrid items={SKY_ITEMS} />
                    </div>
                </Card>
            </Popup>
        </>
    );
};
