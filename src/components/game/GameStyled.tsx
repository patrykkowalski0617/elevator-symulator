import styled, { createGlobalStyle, css, keyframes } from "styled-components";
import { BAR, BODY, DISPLAY, FS, H, R as RAD, SP, T } from "./theme";
import { BUILDING_MAX_W, DESK_BAR, DESK_BW, DESK_GAP_CSS, DESK_GROUP, DESK_PANEL_W, DESK_X, DESK_X_ALONE, DESK_X_SHOP } from "../../layout";

const fadeIn = keyframes`
    from { opacity: 0; }
    to { opacity: 1; }
`;
const pop = keyframes`
    from { opacity: 0; transform: translateY(8px) scale(0.97); }
    to { opacity: 1; transform: none; }
`;

const slideIn = keyframes`
    0% { opacity: 0; transform: translateX(-10px); }
    8%, 86% { opacity: 1; transform: none; }
    100% { opacity: 0; transform: translateY(-6px); }
`;

// the universal reset of the page sets a face on every element, so the panels set theirs again inside
const uiFont = css`
    &,
    & * {
        font-family: ${BODY};
    }
`;

// numbers and titles: the narrow face of elevator panels
const display = css`
    &&& {
        font-family: ${DISPLAY};
        font-variant-numeric: tabular-nums;
    }
`;

// the same, inside a nested rule (it already out-ranks the universal reset there)
const displayPlain = css`
    font-family: ${DISPLAY};
    font-variant-numeric: tabular-nums;
`;

const panelCss = css`
    ${uiFont}
    background: linear-gradient(180deg, rgba(28, 31, 37, 0.97), rgba(20, 22, 27, 0.97));
    color: ${T.text};
    border: 1px solid ${T.line};
    border-radius: ${RAD.lg}px;
    padding: ${SP[3]}px;
    font-size: ${FS.md}px;
    line-height: 1.45;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.04);
`;

const focusRing = css`
    &:focus {
        outline: none;
    }
    &:focus-visible {
        outline: 2px solid ${T.lamp};
        outline-offset: 2px;
    }
`;

// left column: how the game is going
export const Hud = styled.div`
    ${panelCss}
    position: fixed;
    left: 14px;
    top: 62px;
    width: 248px;
    z-index: 50;
    /* taller than the window: scroll inside the panel */
    max-height: calc(100vh - 76px);
    overflow-y: auto;
    /* a wide screen: the panel stands next to the building (at most BUILDING_MAX_W wide, in the middle), not at the far edge of the window */
    @media (min-width: 1320px) {
        left: calc(50vw - ${BUILDING_MAX_W / 2}px - ${SP[5]}px - 248px);
    }
    @media (max-width: 1180px) {
        max-height: calc((100vh - 76px) / 0.84);
        transform: scale(0.84);
        transform-origin: top left;
    }
    @media (max-width: 820px) {
        position: static;
        transform: none;
        max-height: none;
        overflow: visible;
        width: auto;
        margin: ${SP[2]}px;
    }
`;

// where the building stands: in the middle until the shop appears, then it makes room for it (the building slides, see BuildingStyled)
export const DeskVars = createGlobalStyle`
    :root { --desk-x: ${DESK_X_ALONE}; }
    :root[data-shop="1"] { --desk-x: ${DESK_X_SHOP}; }
`;

// the shop: a panel beside the building (centered up and down in the room under the bar), set apart from the building
export const SidePanel = styled.div`
    ${panelCss}
    position: fixed;
    left: calc(${DESK_X} + ${DESK_BW} + ${DESK_GAP_CSS});
    top: calc(${DESK_BAR}px + (100vh - ${DESK_BAR}px) / 2);
    transform: translateY(-50%);
    width: ${DESK_PANEL_W}px;
    z-index: 50;
    animation: ${fadeIn} 0.6s ease-out;
    max-height: calc(100vh - ${DESK_BAR}px - 28px);
    overflow-y: auto;
    /* the head of the panel already says "Shop" */
    .shop-title {
        display: none;
    }
    @media (max-width: 1180px) {
        max-height: calc((100vh - ${DESK_BAR}px - 28px) / 0.84);
        transform: translateY(-50%) scale(0.84);
        transform-origin: left center;
    }
    @media (max-width: 820px) {
        position: static;
        transform: none;
        max-height: none;
        overflow: visible;
        width: auto;
        margin: ${SP[2]}px;
    }
`;

export const Title = styled.div`
    ${display}
    font-weight: 600;
    font-size: ${FS.lg}px;
    letter-spacing: 0.01em;
    margin-bottom: ${SP[2]}px;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: ${SP[2]}px;
`;

export const Small = styled.div`
    font-size: ${FS.sm}px;
    color: ${T.muted};
    line-height: 1.45;
`;

export const Row = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: ${SP[2]}px;
    margin: ${SP[2]}px 0;
`;

// the difficulty of the run, next to the name of the tower
export const Pill = styled.span<{ tone?: "easy" | "normal" | "hard" }>`
    display: inline-flex;
    align-items: center;
    box-sizing: border-box;
    height: ${H.readout}px;
    padding: 0 ${SP[2]}px;
    border-radius: ${RAD.sm}px;
    font-size: ${FS.md}px;
    font-weight: 600;
    line-height: 1;
    color: ${props => (props.tone === "hard" ? "#ffb4a8" : props.tone === "easy" ? "#a6e8bb" : "#f2d79a")};
    background: ${props => (props.tone === "hard" ? "rgba(229, 96, 79, 0.16)" : props.tone === "easy" ? "rgba(92, 196, 122, 0.16)" : "rgba(230, 176, 53, 0.16)")};
    border: 1px solid ${props => (props.tone === "hard" ? "rgba(229, 96, 79, 0.45)" : props.tone === "easy" ? "rgba(92, 196, 122, 0.45)" : "rgba(230, 176, 53, 0.45)")};
`;

// the one lit thing: numbers on a dark glass plate, in the amber of a floor indicator
export const Display = styled.span<{ big?: boolean }>`
    ${display}
    display: inline-flex;
    align-items: center;
    box-sizing: border-box;
    min-height: ${props => (props.big ? "auto" : H.readout + "px")};
    padding: ${props => (props.big ? SP[1] + "px " + SP[3] + "px" : "0 " + SP[2] + "px")};
    border-radius: ${RAD.sm}px;
    background: #090a0c;
    border: 1px solid #2a2418;
    box-shadow: inset 0 0 10px rgba(255, 179, 71, 0.07);
    color: ${T.lamp};
    font-size: ${props => (props.big ? FS.display + "px" : FS.md + "px")};
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0.03em;
    text-shadow: 0 0 8px ${T.lampGlow};
    white-space: nowrap;
    small {
        font-size: 0.55em;
        margin-left: ${SP[1]}px;
        color: #b9863a;
        text-shadow: none;
        letter-spacing: 0;
    }
`;

// the clock of the building: the time of day, red in the rush hours
export const ClockChip = styled.span<{ rush: boolean }>`
    display: inline-flex;
    align-items: center;
    box-sizing: border-box;
    height: ${H.readout}px;
    padding: 0 ${SP[2]}px;
    border-radius: ${RAD.sm}px;
    font-size: ${FS.md}px;
    font-weight: 600;
    letter-spacing: 0.04em;
    white-space: nowrap;
    color: ${props => (props.rush ? "#fff" : T.muted)};
    background: ${props => (props.rush ? "#c0392b" : "rgba(255, 255, 255, 0.06)")};
    border: 1px solid ${props => (props.rush ? "#e1685a" : T.line)};
    &&& {
        font-family: ${DISPLAY};
        font-variant-numeric: tabular-nums;
    }
`;

export const Gauge = styled.div`
    margin: ${SP[2]}px 0 ${SP[3]}px;
    .head {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        font-size: ${FS.sm}px;
        color: ${T.muted};
        b {
            ${displayPlain}
            font-size: ${FS.base}px;
            color: ${T.text};
            font-weight: 600;
        }
    }
`;

export const Meter = styled.div`
    height: 8px;
    border-radius: ${RAD.sm}px;
    background: #2a2f38;
    overflow: hidden;
    margin: ${SP[1]}px 0 0;
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.5);
`;

// asked for while it cannot be used: a red ring and a shake of the head ("no")
const chargeFlash = keyframes`
    0%, 100% { box-shadow: 0 0 0 0 rgba(255, 90, 80, 0); transform: translateX(0); }
    15% { box-shadow: 0 0 0 3px rgba(255, 90, 80, 0.9), 0 0 14px rgba(255, 90, 80, 0.7); transform: translateX(-4px); }
    30% { transform: translateX(4px); }
    45% { transform: translateX(-3px); }
    60% { box-shadow: 0 0 0 3px rgba(255, 90, 80, 0.6); transform: translateX(2px); }
    75% { transform: translateX(0); }
`;

// a bar with its name written on it (the phone has no room for a line above it)
export const LabeledMeter = styled.div<{ flash?: boolean }>`
    position: relative;
    ${props => (props.flash ? css`animation: ${chargeFlash} 0.9s ease-out;` : "")}
    flex: 1;
    height: ${BAR.meter}px;
    border-radius: ${RAD.sm}px;
    background: #2a2f38;
    overflow: hidden;
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.5);
    .label {
        position: absolute;
        left: ${SP[2]}px;
        right: ${SP[2]}px;
        top: 0;
        z-index: 1;
        display: flex;
        justify-content: space-between;
        font-size: ${FS.xs}px;
        font-weight: 600;
        line-height: ${BAR.meter}px;
        color: #fff;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.75);
    }
`;

export const MeterFill = styled.div<{ pct: number; color: string }>`
    height: 100%;
    width: ${props => Math.max(0, Math.min(100, props.pct))}%;
    background: ${props => props.color};
    border-radius: ${RAD.sm}px;
    transition: width 0.3s, background 0.3s;
`;

export const Tiles = styled.div`
    display: grid;
    grid-template-columns: 1.25fr 1fr 1fr;
    gap: ${SP[1]}px;
    margin: ${SP[1]}px 0 ${SP[2]}px;
`;

export const Tile = styled.div`
    background: ${T.plate};
    border: 1px solid ${T.line};
    border-radius: ${RAD.md}px;
    padding: ${SP[1]}px ${SP[2]}px ${SP[2]}px;
    min-width: 0;
    .label {
        font-size: ${FS.xs}px;
        color: ${T.muted};
        white-space: nowrap;
    }
    .value {
        ${displayPlain}
        font-size: ${FS.xl}px;
        font-weight: 600;
        line-height: 1.2;
        color: ${T.text};
        white-space: nowrap;
    }
    .value.coin {
        color: ${T.lamp};
    }
    .sub {
        font-size: ${FS.xs}px;
        color: ${T.lamp}; /* the income is coins: the color of the coins */
        white-space: nowrap;
    }
    .sub.neg {
        color: ${T.alarm};
    }
`;

export const Btn = styled.button<{ primary?: boolean; small?: boolean }>`
    ${uiFont}
    ${focusRing}
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${SP[1]}px;
    cursor: pointer;
    color: ${props => (props.primary ? T.lampInk : T.text)};
    background: ${props => (props.primary ? T.lamp : T.plate)};
    border: 1px solid ${props => (props.primary ? "#ffc878" : T.line)};
    box-sizing: border-box;
    border-radius: ${RAD.md}px;
    min-height: ${props => (props.small ? H.control + "px" : H.touch + "px")};
    padding: ${props => (props.small ? "0 " + SP[3] + "px" : "0 " + SP[4] + "px")};
    font-size: ${props => (props.small ? FS.md + "px" : FS.lg + "px")};
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
    transition: background 0.15s, border-color 0.15s, transform 0.08s;
    /* only a real pointer hovers: on a touch screen :hover sticks to whatever the finger last left (e.g. after a swipe) */
    @media (hover: hover) {
        &:hover:not(:disabled) {
            background: ${props => (props.primary ? "#ffc268" : T.plateHi)};
            border-color: ${props => (props.primary ? "#ffd69b" : "#46505e")};
        }
    }
    &:active:not(:disabled) {
        transform: translateY(1px);
    }
    &:disabled {
        opacity: 0.45;
        cursor: default;
    }
`;

// a round button with just an icon
export const IconBtn = styled.button`
    ${uiFont}
    ${focusRing}
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: ${H.control}px;
    height: ${H.control}px;
    flex: none;
    cursor: pointer;
    color: ${T.text};
    background: ${T.plate};
    border: 1px solid ${T.line};
    border-radius: ${RAD.md}px;
    &:hover {
        background: ${T.plateHi};
    }
`;

// a set of choices side by side: the chosen one is lit
export const Segmented = styled.div`
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: ${SP[1]}px;
    padding: ${SP[1]}px;
    background: #12141a;
    border: 1px solid ${T.line};
    border-radius: ${RAD.md}px;
    button {
        ${uiFont}
        ${focusRing}
        cursor: pointer;
        padding: ${SP[2]}px ${SP[2]}px;
        border-radius: ${RAD.sm}px;
        border: 0;
        background: transparent;
        color: ${T.muted};
        font-size: ${FS.md}px;
        font-weight: 600;
        &:hover {
            color: ${T.text};
        }
        &.on {
            background: ${T.lamp};
            color: ${T.lampInk};
        }
    }
`;

export const Shop = styled.div`
    margin-top: ${SP[1]}px;
`;

export const ShopItem = styled.button<{ affordable: boolean }>`
    ${uiFont}
    ${focusRing}
    display: block;
    width: 100%;
    text-align: left;
    cursor: ${props => (props.affordable ? "pointer" : "default")};
    color: ${T.text};
    background: ${T.plate};
    border: 1px solid ${props => (props.affordable ? T.lamp : T.line)};
    border-radius: ${RAD.md}px;
    padding: ${SP[2]}px ${SP[3]}px ${SP[2]}px;
    margin: ${SP[2]}px 0;
    box-shadow: ${props => (props.affordable ? `0 0 0 3px rgba(255, 179, 71, 0.12), 0 0 18px rgba(255, 179, 71, 0.1)` : "none")};
    transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;
    &:hover {
        background: ${props => (props.affordable ? T.plateHi : T.plate)};
    }
    .name {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: ${SP[2]}px;
        font-weight: 600;
        font-size: ${FS.md}px;
        color: ${props => (props.affordable ? T.text : "#c3c9d1")};
    }
    .price {
        ${displayPlain}
        display: inline-flex;
        align-items: center;
        gap: ${SP[1]}px;
        font-size: ${FS.base}px;
        font-weight: 600;
        padding: 0 ${SP[2]}px 0 ${SP[1]}px;
        border-radius: ${RAD.sm}px;
        white-space: nowrap;
        color: ${props => (props.affordable ? T.lamp : T.muted)};
        background: ${props => (props.affordable ? "rgba(255, 179, 71, 0.14)" : "rgba(255, 255, 255, 0.05)")};
    }
    .price.plain {
        font-size: ${FS.sm}px;
        font-weight: 500;
    }
    .text {
        margin-top: ${SP[1]}px;
        font-size: ${FS.sm}px;
        color: ${props => (props.affordable ? "#b4bcc7" : T.dim)};
        line-height: 1.45;
    }
    .fee {
        display: flex;
        align-items: baseline;
        gap: ${SP[2]}px;
        margin-top: ${SP[2]}px;
        padding: ${SP[1]}px ${SP[2]}px;
        border-radius: ${RAD.sm}px;
        border: 1px dashed ${T.info};
        background: rgba(127, 176, 255, 0.08);
        font-size: ${FS.sm}px;
        color: ${T.info};
        line-height: 1.35;
    }
    .fee.salary {
        border-color: ${T.caution};
        background: rgba(230, 176, 53, 0.08);
        color: ${T.caution};
    }
    .fee b {
        white-space: nowrap;
    }
    .pips {
        display: flex;
        gap: ${SP[1]}px;
        margin-top: ${SP[2]}px;
    }
    .pip {
        width: 14px;
        height: 4px;
        border-radius: 2px;
        background: #3a404b;
    }
    .pip.on {
        background: ${T.lamp};
    }
`;

/** the line over the shop list: what the people and services bought so far cost every minute */
export const Payroll = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: ${SP[2]}px;
    margin: ${SP[2]}px 0;
    padding: ${SP[1]}px ${SP[3]}px;
    border-radius: ${RAD.sm}px;
    border: 1px dashed ${T.alarm};
    font-size: ${FS.sm}px;
    color: ${T.muted};
    b {
        ${displayPlain}
        color: ${T.alarm};
        font-size: ${FS.base}px;
    }
`;

export const Locked = styled.div`
    display: flex;
    align-items: center;
    gap: ${SP[1]}px;
    margin: ${SP[2]}px ${SP[1]}px ${SP[1]}px;
    font-size: ${FS.sm}px;
    color: ${T.dim};
`;

export const Tip = styled.div`
    margin-top: ${SP[2]}px;
    padding: ${SP[1]}px 0 ${SP[1]}px ${SP[2]}px;
    border-left: 2px solid ${T.lamp};
    font-size: ${FS.sm}px;
    color: ${T.muted};
    line-height: 1.45;
`;

// the recharging skill: its bar slides in stripes; when the player asks too early the whole chip flashes ("hey, it is still charging")
const chargeStripes = keyframes`
    from { background-position: 0 0; }
    to { background-position: 16px 0; }
`;
export const CarChip = styled.button<{ fill: number; holding: boolean; charging?: boolean; flash?: boolean }>`
    ${uiFont}
    ${focusRing}
    position: relative;
    overflow: hidden;
    box-sizing: border-box;
    height: ${H.control}px;
    font-size: ${FS.md}px;
    font-weight: 600;
    /* in use or recharging it cannot be used: dim, dashed and with no hand cursor */
    color: ${props => (props.holding || props.charging ? T.muted : T.text)};
    cursor: ${props => (props.holding || props.charging ? "not-allowed" : "pointer")};
    background: ${props => (props.holding || props.charging ? "rgba(0, 0, 0, 0.25)" : T.plate)};
    border: 1px ${props => (props.holding || props.charging ? "dashed" : "solid")} ${props => (props.holding ? T.lamp : props.charging ? T.info : T.line)};
    border-radius: ${RAD.md}px;
    padding: 0 ${SP[3]}px;
    margin: 0 ${SP[2]}px ${SP[2]}px 0;
    white-space: nowrap;
    ${props => (props.flash ? css`animation: ${chargeFlash} 0.9s ease-out;` : "")}
    &::before {
        content: "";
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: ${props => props.fill * 100}%;
        background: ${props =>
            props.holding
                ? "rgba(255, 179, 71, 0.4)"
                : props.charging
                ? css`repeating-linear-gradient(115deg, rgba(127, 176, 255, 0.4) 0 8px, rgba(127, 176, 255, 0.2) 8px 16px)`
                : "rgba(92, 196, 122, 0.22)"};
        ${props => (props.charging ? css`animation: ${chargeStripes} 0.7s linear infinite;` : "")}
        transition: width 0.25s linear;
    }
    span {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: ${SP[2]}px;
    }
`;

// phone: how the "send a car" skill stands, as a slim gauge next to the satisfaction meter: it is a readout, not a button
// (the skill is used on a floor, by holding it). A fill shows the recharge; a red shake when it is asked for too early.
export const SendStatus = styled.div<{ fill: number; state: "ready" | "busy" | "charging"; flash?: boolean }>`
    ${uiFont}
    position: relative;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${SP[1]}px;
    box-sizing: border-box;
    /* one width whatever it says: the meter next to it must not jump */
    width: 96px;
    height: ${BAR.meter}px;
    padding: 0 ${SP[2]}px;
    border-radius: ${RAD.sm}px;
    overflow: hidden;
    background: #2a2f38;
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.5);
    font-size: ${FS.xs}px;
    font-weight: 600;
    white-space: nowrap;
    color: ${props => (props.state === "ready" ? "#7fd39a" : props.state === "busy" ? T.lamp : T.muted)};
    ${props => (props.flash ? css`animation: ${chargeFlash} 0.9s ease-out;` : "")}
    &::before {
        content: "";
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        /* only the recharge fills up (like the meter next to it); ready and busy are just words on the track */
        width: ${props => (props.state === "charging" ? props.fill * 100 : 0)}%;
        background: rgba(127, 176, 255, 0.3);
        transition: width 0.25s linear;
    }
    > * {
        position: relative;
    }
`;

// full-screen dim with a card in the middle
// `full`: on a phone it covers the whole screen, bars included (the catalog needs all the room it can get)
export const Overlay = styled.div<{ full?: boolean }>`
    ${uiFont}
    position: fixed;
    inset: 0;
    z-index: 80;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: ${SP[3]}px;
    background: rgba(8, 9, 12, 0.72);
    backdrop-filter: blur(3px);
    color: ${T.text};
    /* on a phone the top and the bottom bar stay above the overlay: the card lives between them */
    @media (max-width: 820px) {
        ${props =>
            props.full
                ? css`
                      z-index: 95;
                      padding: env(safe-area-inset-top, 0px) 0 env(safe-area-inset-bottom, 0px);
                      > * {
                          height: 100%;
                          max-width: none !important;
                          border-radius: 0 !important;
                      }
                  `
                : css`
                      padding: ${BAR.top + SP[2]}px ${SP[3]}px calc(${BAR.bottom + SP[2]}px + env(safe-area-inset-bottom, 0px));
                  `}
        > * {
            max-height: 100% !important;
        }
    }
`;

export const Card = styled.div`
    ${panelCss}
    animation: ${pop} 0.25s ease-out;
    width: 100%;
    max-width: min(92vw, 460px);
    max-height: 92vh;
    overflow: auto;
    padding: ${SP[5]}px ${SP[5]}px ${SP[5]}px;
    border-radius: ${RAD.lg}px;
    font-size: ${FS.base}px;
    h1 {
        ${displayPlain}
        margin: 0 0 ${SP[1]}px;
        font-size: ${FS.h1}px;
        font-weight: 600;
        letter-spacing: 0.005em;
        line-height: 1.1;
    }
    h2 {
        ${displayPlain}
        margin: 0 0 ${SP[2]}px;
        font-size: ${FS.h2}px;
        font-weight: 600;
        line-height: 1.2;
    }
    p {
        color: ${T.text};
        margin: 0 0 ${SP[2]}px;
    }
    @media (max-width: 560px) {
        padding: ${SP[5]}px ${SP[4]}px ${SP[4]}px;
    }
`;

export const LevelGrid = styled.div`
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: ${SP[2]}px;
    margin: ${SP[3]}px 0;
    @media (max-width: 560px) {
        grid-template-columns: 1fr;
    }
`;

export const LevelCard = styled.button<{ locked: boolean }>`
    ${uiFont}
    ${focusRing}
    text-align: left;
    color: ${T.text};
    background: ${T.plate};
    border: 1px solid ${T.line};
    border-radius: ${RAD.md}px;
    padding: ${SP[3]}px ${SP[3]}px;
    cursor: ${props => (props.locked ? "default" : "pointer")};
    opacity: ${props => (props.locked ? 0.4 : 1)};
    transition: border-color 0.15s, background 0.15s;
    &:hover {
        border-color: ${props => (props.locked ? T.line : T.lamp)};
        background: ${props => (props.locked ? T.plate : T.plateHi)};
    }
    b {
        font-size: ${FS.base}px;
    }
`;

export const Faces = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(118px, 1fr));
    gap: ${SP[2]}px;
    margin-top: ${SP[2]}px;
`;

export const FaceCard = styled.div<{ seen: boolean }>`
    position: relative;
    background: ${T.plate};
    border: 1px solid ${props => (props.seen ? "#5a4526" : T.line)};
    border-radius: ${RAD.md}px;
    padding: ${SP[2]}px ${SP[2]}px;
    text-align: center;
    font-size: ${FS.xs}px;
    line-height: 1.45;
    color: ${props => (props.seen ? "#cfd5dd" : T.dim)};
    b {
        color: ${props => (props.seen ? T.text : T.muted)};
        font-size: ${FS.sm}px;
    }
    .face {
        font-size: ${props => (props.seen ? "26px" : "22px")};
        filter: ${props => (props.seen ? "none" : "grayscale(1) brightness(0.5)")};
    }
`;

// notifications live on the roof of the building: one line, the newest message
export const Toasts = styled.div`
    position: fixed;
    /* over the building */
    left: calc(${DESK_X} + ${DESK_BW} / 2);
    transform: translateX(-50%);
    width: min(560px, ${DESK_BW});
    min-width: 330px;
    /* --roof-top = 20px above the building; the roof itself is 30px tall, so the message (about 30px) stands right above the roof:
       building top - 62px. The room above the tallest building (DESK_TOP - bar = 62px) is made for exactly this. */
    top: calc(var(--roof-top, 70px) - 42px);
    z-index: 70;
    display: flex;
    flex-direction: column;
    align-items: center;
    pointer-events: none;
    & > *:not(:last-child) {
        display: none;
    }
    @media (max-width: 820px) {
        left: 50%;
        width: calc(100vw - 28px);
        min-width: 0;
        top: ${BAR.top + SP[1] + 2}px;
    }
`;

export const Toast = styled.div<{ tone: string }>`
    ${uiFont}
    animation: ${slideIn} 4.5s ease-in-out forwards;
    font-size: ${FS.md}px;
    font-weight: 500;
    line-height: 1.4;
    color: ${T.text};
    padding: ${SP[1]}px ${SP[3]}px ${SP[1]}px ${SP[3]}px;
    border-radius: ${RAD.sm}px;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    background: rgba(24, 27, 33, 0.96);
    border: 1px solid ${T.line};
    border-left: 4px solid
        ${props =>
            props.tone === "bad"
                ? T.alarm
                : props.tone === "vip"
                ? "#e6c04a"
                : props.tone === "face"
                ? T.info
                : props.tone === "surge"
                ? T.lamp
                : T.good};
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);
    /* press (or touch) a notification and it stays as long as it is held */
    pointer-events: auto;
    cursor: pointer;
    user-select: none;
    -webkit-touch-callout: none;
    touch-action: manipulation;
    &:active,
    &:hover {
        animation-play-state: paused;
    }
    @media (max-width: 820px) {
        font-size: ${FS.sm}px;
    }
`;

export const Banner = styled.div`
    ${uiFont}
    padding: ${SP[2]}px ${SP[3]}px;
    border-radius: ${RAD.md}px;
    background: ${T.lamp};
    color: ${T.lampInk};
    font-weight: 700;
    text-align: center;
    pointer-events: none;
`;

export const Stars = styled.div`
    font-size: ${FS.h1}px;
    letter-spacing: 6px;
    margin: ${SP[2]}px 0;
    color: ${T.lamp};
    text-shadow: 0 0 12px ${T.lampGlow};
`;

// the bar on top, the same on a phone and on a computer: the key numbers stay in view. On a computer it spans the window, and its
// content is as wide as the building and lines up with it.
export const MiniBar = styled.div`
    ${uiFont}
    display: block;
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 85;
    box-sizing: border-box;
    height: ${BAR.top}px;
    padding: ${SP[2]}px ${SP[3]}px;
    background: rgba(15, 17, 21, 0.97);
    border-bottom: 1px solid ${T.line};
    color: ${T.text};
    font-size: ${FS.md}px;
    @media (min-width: 821px) {
        /* on a computer the windows (the catalog, the menu) cover the bar: on a phone the bar stays above them */
        z-index: 60;
        padding-left: ${DESK_X};
        padding-right: max(${SP[3]}px, calc(100vw - ${DESK_X} - ${DESK_BW}));
        /* the strip with the difficulty reaches the edges of the window */
        > div:first-child {
            margin-left: calc(-1 * ${DESK_X}) !important;
            margin-right: calc(-1 * max(${SP[3]}px, calc(100vw - ${DESK_X} - ${DESK_BW}))) !important;
            padding-left: ${DESK_X} !important;
            /* the text keeps to the same max width as the bar below: the version sits at its right edge */
            padding-right: max(${SP[3]}px, calc(100vw - ${DESK_X} - ${DESK_BW})) !important;
        }
    }
`;

export const MiniRow = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: ${SP[2]}px;
    .name {
        ${displayPlain}
        font-size: ${FS.lg}px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: ${SP[2]}px;
        min-width: 0;
        white-space: nowrap;
    }
    .nums {
        display: flex;
        align-items: center;
        gap: ${SP[2]}px;
    }
`;

// phone: the thin strip at the bottom (the difficulty) and the sheet that slides over it
export const Bar = styled.div`
    ${uiFont}
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    box-sizing: border-box;
    height: calc(${BAR.bottom}px + env(safe-area-inset-bottom, 0px));
    z-index: 86;
    display: flex;
    align-items: center;
    gap: ${SP[2]}px;
    padding: 0 ${SP[3]}px env(safe-area-inset-bottom, 0px);
    justify-content: center;
    background: rgba(15, 17, 21, 0.97);
    border-top: 1px solid ${T.line};
    color: ${T.muted};
    font-size: ${FS.xs}px;
    /* everything in the bar sits on one line and keeps the one gap: no margins of its own */
    > * {
        margin: 0;
        flex: none;
    }
    /* the first one (the car chip) is the one that gives way on a narrow phone */
    > :first-child {
        flex: 1 1 0;
        min-width: 0;
        text-overflow: ellipsis;
    }
`;

export const Sheet = styled.div`
    ${uiFont}
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 88;
    max-height: 72vh;
    overflow: auto;
    padding: ${SP[2]}px ${SP[3]}px calc(${SP[4]}px + env(safe-area-inset-bottom, 0px));
    background: rgba(20, 22, 27, 0.99);
    border-top: 1px solid #454c58;
    border-radius: ${RAD.lg}px ${RAD.lg}px 0 0;
    box-shadow: 0 -12px 36px rgba(0, 0, 0, 0.55);
    font-size: ${FS.md}px;
    color: ${T.text};
    animation: ${pop} 0.2s ease-out;
    .grab {
        width: 38px;
        height: 4px;
        border-radius: ${RAD.sm}px;
        background: #4a525f;
        margin: ${SP[1]}px auto ${SP[3]}px;
    }
`;

// something new can be bought: the cart and its number pop and glow once
const cartPing = keyframes`
    0% { transform: scale(1); filter: none; }
    25% { transform: scale(1.5) rotate(-8deg); filter: drop-shadow(0 0 6px #fff3c4) brightness(1.5); }
    55% { transform: scale(1.2) rotate(5deg); filter: drop-shadow(0 0 4px #fff3c4) brightness(1.25); }
    100% { transform: scale(1); filter: none; }
`;
export const CartPing = styled.span<{ ping?: boolean }>`
    display: inline-flex;
    align-items: center;
    gap: 3px;
    flex: none;
    transform-origin: 50% 60%;
    animation: ${props => (props.ping ? css`${cartPing} 0.9s ease-out` : "none")};
    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

// the shop button turns gold when something can be bought (steadily: no blinking)
export const ShopBtn = styled(Btn)<{ ready: boolean }>`
    position: relative;
    ${props =>
        props.ready
            ? css`
                  color: ${T.lampInk};
                  background: ${T.lamp};
                  border-color: #ffc878;
                  /* it stays gold whatever the pointer does */
                  &&:hover:not(:disabled),
                  &&:active:not(:disabled),
                  &&:focus {
                      color: ${T.lampInk};
                      background: #ffc268;
                      border-color: #ffd69b;
                  }
              `
            : ""}
    .count {
        min-width: 20px;
        padding: 0 ${SP[1]}px;
        border-radius: ${RAD.sm}px;
        background: ${T.lampInk};
        color: ${T.lamp};
        font-size: ${FS.xs}px;
        line-height: 20px;
        text-align: center;
    }
    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const alarmBlink = keyframes`
    from { background: #8c0f0a; }
    to { background: #d92b20; }
`;

// the fire alarm: a red strip across the top of the screen
export const AlarmBanner = styled.div`
    ${uiFont}
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 90;
    padding: ${SP[2]}px ${SP[3]}px;
    text-align: center;
    font-size: ${FS.sm}px;
    font-weight: 600;
    color: #fff;
    animation: ${alarmBlink} 0.5s ease-in-out infinite alternate;
    pointer-events: none;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
        background: #b3201a;
    }
`;

// a power cut: a gray strip at the top (the darkness itself is in the building: see Blackout; the rest of the screen stays as it is)
export const PowerDim = styled.div`
    ${uiFont}
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 29;
    pointer-events: none;
    div {
        padding: ${SP[2]}px ${SP[3]}px;
        text-align: center;
        font-size: ${FS.sm}px;
        font-weight: 600;
        color: #ffe9a8;
        background: rgba(30, 32, 40, 0.94);
    }
`;

// a row of equal buttons (the actions under the numbers of the HUD)
export const Actions = styled.div`
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: ${SP[2]}px;
    margin-top: ${SP[3]}px;
    & > button {
        padding: 0 ${SP[2]}px;
        min-width: 0;
    }
`;

// the test lab: a plain panel of sections inside the HUD (the same base as everything else)
export const LabBox = styled.div`
    margin-top: ${SP[3]}px;
    padding-top: ${SP[3]}px;
    border-top: 1px solid ${T.line};
    font-size: ${FS.sm}px;
    color: ${T.muted};
    h3 {
        ${displayPlain}
        margin: ${SP[3]}px 0 ${SP[2]}px;
        font-size: ${FS.lg}px;
        font-weight: 600;
        color: ${T.text};
    }
    h3:first-child {
        margin-top: 0;
    }
`;

// the test lab, always open in development: a column to the left of the building (under the top bar), with its own scroll
export const LabDock = styled.div`
    position: fixed;
    left: 0;
    top: ${BAR.top}px;
    bottom: 0;
    width: 236px;
    overflow-y: auto;
    z-index: 40;
    padding: ${SP[2]}px ${SP[3]}px ${SP[4]}px;
    background: rgba(18, 20, 26, 0.93);
    border-right: 1px solid ${T.line};
    & > div {
        margin-top: 0;
        padding-top: 0;
        border-top: 0;
    }
`;

export const LabChips = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: ${SP[2]}px;
    margin: 0 0 ${SP[2]}px;
    & button {
        min-height: ${H.readout}px;
        padding: 0 ${SP[2]}px;
        font-size: ${FS.sm}px;
    }
    /* a chip with its tick: what has been looked at is dimmed */
    & > span {
        display: inline-flex;
        gap: 2px;
    }
    & > span[data-done="1"] > button:last-child {
        opacity: 0.5;
    }
    & > span > button:first-child {
        padding: 0 ${SP[1]}px;
    }
`;

export const LabStep = styled.div`
    display: flex;
    align-items: center;
    gap: ${SP[2]}px;
    margin-bottom: ${SP[1]}px;
    .name {
        flex: 1;
        min-width: 0;
        color: ${T.text};
    }
    .level {
        width: 36px;
        text-align: center;
        font-variant-numeric: tabular-nums;
    }
    button {
        min-height: ${H.readout}px;
        width: ${H.readout}px;
        padding: 0;
    }
`;

// phone: the lesson of the moment, a strip under the top bar (on a computer the lesson is the Tip in the HUD)
export const CoachStrip = styled.div`
    ${uiFont}
    position: fixed;
    top: ${BAR.top + SP[2]}px;
    left: ${SP[3]}px;
    right: ${SP[3]}px;
    z-index: 84;
    padding: ${SP[2]}px ${SP[3]}px;
    border-radius: ${RAD.md}px;
    border-left: 2px solid ${T.lamp};
    background: rgba(15, 17, 21, 0.94);
    color: ${T.text};
    font-size: ${FS.sm}px;
    line-height: 1.45;
    pointer-events: none;
`;
