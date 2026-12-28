import React from "react";
import styled from "styled-components";
import { DoorIcon } from "./DoorIcon";
import { SP } from "./theme";
import { DARK, HANDSET } from "../car/CallCard";
import { Decor, Dude, HallDisplay, HoldSign, Speaker, Utility } from "../floor/FloorStyled";
import { ExpressLabel } from "../shaft/ShaftStyled";
import { ConciergeHat, StickManHead, StickManStyled } from "../stickman/StickManStyled";

// The picture of every thing in the shop is THE THING ITSELF, as the building draws it once it is bought (at its best level), held still
// and only made bigger. The extra car is the game's doors with a plus.

/** the box of a picture; every piece is scaled to fit it */
const Box = styled.span`
    position: relative;
    flex: none;
    width: 52px;
    height: 40px;
    display: inline-flex;
    justify-content: center;
    align-items: center;
    /* a picture stands still */
    * {
        animation: none !important;
    }
`;

/** takes a piece of the building off its wall: no place of its own any more, only its size */
const loose: React.CSSProperties = { position: "relative", left: 0, top: 0, right: 0, bottom: 0 };

/** a piece of the building, made bigger and put exactly in the middle of the box (its own size is the size it has in the game, so it is centred by its middle) */
const Scaled: React.FC<{ by: number; children: React.ReactNode }> = ({ by, children }) => (
    <span style={{ position: "absolute", left: "50%", top: "50%", display: "flex", whiteSpace: "nowrap", transform: `translate(-50%, -50%) scale(${by})` }}>{children}</span>
);

/** the yellow of the service car and of the plus */
const YELLOW = "#f2b705";

const Car: React.FC<{ band?: boolean }> = ({ band }) => (
    <span style={{ position: "relative", display: "inline-flex" }}>
        <DoorIcon size={32} />
        {band ? (
            <i style={{ position: "absolute", left: 0, right: 0, top: 0, height: 8, background: YELLOW }} />
        ) : (
            <b style={{ position: "absolute", right: -SP[2], bottom: -SP[1], fontSize: 16, lineHeight: 1, color: YELLOW, textShadow: "0 0 2px #000" }}>+</b>
        )}
    </span>
);

const piece = (id: string): React.ReactNode => {
    switch (id) {
        case "car":
            return <Car />;
        case "service":
            return <Car band />;
        case "doors":
            return <DoorIcon size={32} trim={3} />;
        case "coffee":
            return (
                <Decor style={loose}>
                    <span>
                        <b>
                            <em />
                        </b>
                        <u />
                    </span>
                    <i />
                </Decor>
            );
        case "music":
            return (
                <Scaled by={1.3}>
                    <span style={{ display: "block", width: 30, height: 16 }}>
                        <Speaker style={loose}>
                            <span>♪</span>
                            <span>♫</span>
                        </Speaker>
                    </span>
                </Scaled>
            );
        case "sensor":
            return (
                <Scaled by={2}>
                    <HoldSign style={loose}>✋</HoldSign>
                </Scaled>
            );
        case "maintenance":
            return (
                <Scaled by={1.3}>
                    <Utility style={loose}>
                        <b className="gold">
                            <u />
                        </b>
                    </Utility>
                </Scaled>
            );
        case "parking":
            return (
                <Scaled by={1.6}>
                    <Utility style={loose}>
                        <s>
                            <span />
                            <span className="p" />
                            <span className="x" />
                        </s>
                    </Utility>
                </Scaled>
            );
        case "vipkey":
            return (
                <Scaled by={2}>
                    <Utility style={loose}>
                        <i />
                    </Utility>
                </Scaled>
            );
        case "express":
            // the plate of the faster express car
            return (
                <Scaled by={1.2}>
                    <ExpressLabel turbo style={{ ...loose, display: "block", width: 34 }}>
                        {"»EXPRESS»"}
                    </ExpressLabel>
                </Scaled>
            );
        case "indicator":
            return (
                <Scaled by={1.1}>
                    <HallDisplay style={{ ...loose, width: 36 }}>
                        <b>▲3</b>
                        <u>
                            <s className="on" />
                            <s className="dn" />
                        </u>
                    </HallDisplay>
                </Scaled>
            );
        case "speed":
            // the blue chevrons of a car with all four levels, on the dark of its cabin
            return (
                <span style={{ width: 32, height: 24, borderRadius: SP[1], background: "#1d2026", display: "flex", justifyContent: "center", alignItems: "center" }}>
                    {/* the chevrons of SpeedMarks, but on their own: a flex box centers them (the marks of the cabin are pinned to its left edge) */}
                    <span style={{ font: "900 18px/1 Arial, sans-serif", letterSpacing: -2, color: "#6cd0ff", textShadow: "0 0 3px rgba(108, 208, 255, 0.8)" }}>››››</span>
                </span>
            );
        case "engineer":
            // the green card that lies over a broken car while the phone of the engineer rings
            return (
                <span style={{ width: 28, height: 32, boxSizing: "border-box", border: `2px solid ${DARK}`, borderRadius: 2, background: "rgba(108, 214, 140, 0.6)", display: "flex", justifyContent: "center", alignItems: "center" }}>
                    <svg viewBox="2 2.6 19.8 19.4" width="20" height="20">
                        <path fill={DARK} d={HANDSET} />
                    </svg>
                </span>
            );
        case "dispatcher":
            return (
                <Scaled by={1.4}>
                    <Utility style={loose}>
                        <kbd className="on">
                            <span>📟</span>
                        </kbd>
                    </Utility>
                </Scaled>
            );
        case "concierge":
            return (
                <Scaled by={0.8}>
                    <Dude kind="suit">
                        <StickManStyled color="#2a2d36">
                            <StickManHead>
                                <ConciergeHat />
                                🙂
                            </StickManHead>
                        </StickManStyled>
                        <s />
                    </Dude>
                </Scaled>
            );
        default:
            return null;
    }
};

/** the drawn outline of each picture is put in the middle of its box, measured on the pixels (not on the boxes of the parts): px to move it, x and y */
const CENTRE: { [id: string]: [number, number] } = {
    car: [-3, 0],
    service: [0, 0],
    music: [0, 2],
    vipkey: [1, 1.5],
    speed: [-1, -2],
    indicator: [-1.5, 0],
    concierge: [1, 0.5],
    coffee: [-0.5, 0.5]
};

export const UpgradeIcon: React.FC<{ id: string }> = ({ id }) => {
    const [dx, dy] = CENTRE[id] || [0, 0];
    return (
        <Box aria-hidden>
            <span style={{ position: "absolute", left: 0, top: 0, width: 40, height: 40, display: "flex", justifyContent: "center", alignItems: "center", transform: `translate(${dx}px, ${dy}px)` }}>{piece(id)}</span>
        </Box>
    );
};
