import styled, { css, keyframes } from "styled-components";
import { BAR, BODY, DISPLAY, FS, H, R as RAD, SP, T } from "./theme";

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

// numbers and titles: the narrow face of lift panels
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
        margin: 8px;
    }
`;

// right column: the shop
export const SidePanel = styled.div`
    ${panelCss}
    position: fixed;
    right: 14px;
    top: 62px;
    width: 268px;
    z-index: 50;
    max-height: calc(100vh - 76px);
    overflow-y: auto;
    @media (max-width: 1180px) {
        max-height: calc((100vh - 76px) / 0.84);
        transform: scale(0.84);
        transform-origin: top right;
    }
    @media (max-width: 820px) {
        position: static;
        transform: none;
        max-height: none;
        overflow: visible;
        width: auto;
        margin: 8px;
    }
`;

export const Title = styled.div`
    ${display}
    font-weight: 600;
    font-size: 17px;
    letter-spacing: 0.01em;
    margin-bottom: 8px;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
`;

export const Small = styled.div`
    font-size: 12px;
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
    height: ${H.tag}px;
    padding: 0 ${SP[2]}px;
    border-radius: ${RAD.sm}px;
    font-size: ${FS.xs}px;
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
    font-size: ${props => (props.big ? "30px" : FS.lg + "px")};
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0.03em;
    text-shadow: 0 0 8px ${T.lampGlow};
    white-space: nowrap;
    small {
        font-size: 0.55em;
        margin-left: 4px;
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
    margin: 10px 0 12px;
    .head {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        font-size: 12px;
        color: ${T.muted};
        b {
            ${displayPlain}
            font-size: 14px;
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
    margin: 5px 0 0;
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.5);
`;

// a bar with its name written on it (the phone has no room for a line above it)
export const LabeledMeter = styled.div`
    position: relative;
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
    gap: 6px;
    margin: 4px 0 8px;
`;

export const Tile = styled.div`
    background: ${T.plate};
    border: 1px solid ${T.line};
    border-radius: 10px;
    padding: 6px 8px 7px;
    min-width: 0;
    .label {
        font-size: 11px;
        color: ${T.muted};
        white-space: nowrap;
    }
    .value {
        ${displayPlain}
        font-size: 20px;
        font-weight: 600;
        line-height: 1.2;
        color: ${T.text};
        white-space: nowrap;
    }
    .value.coin {
        color: ${T.lamp};
    }
    .sub {
        font-size: 11px;
        color: ${T.good};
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
    gap: 6px;
    cursor: pointer;
    color: ${props => (props.primary ? T.lampInk : T.text)};
    background: ${props => (props.primary ? T.lamp : T.plate)};
    border: 1px solid ${props => (props.primary ? "#ffc878" : T.line)};
    box-sizing: border-box;
    border-radius: ${RAD.md}px;
    min-height: ${props => (props.small ? H.control + "px" : "44px")};
    padding: ${props => (props.small ? "0 " + SP[3] + "px" : "0 " + SP[4] + "px")};
    font-size: ${props => (props.small ? FS.md + "px" : FS.lg + "px")};
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
    transition: background 0.15s, border-color 0.15s, transform 0.08s;
    &:hover:not(:disabled) {
        background: ${props => (props.primary ? "#ffc268" : T.plateHi)};
        border-color: ${props => (props.primary ? "#ffd69b" : "#46505e")};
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
    gap: 4px;
    padding: 4px;
    background: #12141a;
    border: 1px solid ${T.line};
    border-radius: 12px;
    button {
        ${uiFont}
        ${focusRing}
        cursor: pointer;
        padding: 9px 8px;
        border-radius: 8px;
        border: 0;
        background: transparent;
        color: ${T.muted};
        font-size: 13.5px;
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
    margin-top: 4px;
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
    border-radius: 12px;
    padding: 9px 11px 10px;
    margin: 7px 0;
    box-shadow: ${props => (props.affordable ? `0 0 0 3px rgba(255, 179, 71, 0.12), 0 0 18px rgba(255, 179, 71, 0.1)` : "none")};
    transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;
    &:hover {
        background: ${props => (props.affordable ? T.plateHi : T.plate)};
    }
    .name {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        font-weight: 600;
        font-size: 13.5px;
        color: ${props => (props.affordable ? T.text : "#c3c9d1")};
    }
    .price {
        ${displayPlain}
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 14px;
        font-weight: 600;
        padding: 1px 8px 1px 6px;
        border-radius: 999px;
        white-space: nowrap;
        color: ${props => (props.affordable ? T.lamp : T.muted)};
        background: ${props => (props.affordable ? "rgba(255, 179, 71, 0.14)" : "rgba(255, 255, 255, 0.05)")};
    }
    .price.plain {
        font-size: 12px;
        font-weight: 500;
    }
    .text {
        margin-top: 3px;
        font-size: 12px;
        color: ${props => (props.affordable ? "#b4bcc7" : T.dim)};
        line-height: 1.45;
    }
    .pips {
        display: flex;
        gap: 3px;
        margin-top: 7px;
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

export const Locked = styled.div`
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 10px 2px 2px;
    font-size: 12px;
    color: ${T.dim};
`;

export const Tip = styled.div`
    margin-top: 10px;
    padding: 2px 0 2px 10px;
    border-left: 2px solid ${T.lamp};
    font-size: 12px;
    color: ${T.muted};
    line-height: 1.45;
`;

export const CarChip = styled.button<{ fill: number; holding: boolean }>`
    ${uiFont}
    ${focusRing}
    position: relative;
    overflow: hidden;
    box-sizing: border-box;
    height: ${H.control}px;
    font-size: ${FS.sm}px;
    color: ${T.text};
    cursor: pointer;
    background: ${T.plate};
    border: 1px solid ${props => (props.holding ? T.lamp : T.line)};
    border-radius: ${RAD.md}px;
    padding: 0 ${SP[3]}px;
    margin: 0 ${SP[2]}px ${SP[2]}px 0;
    white-space: nowrap;
    &::before {
        content: "";
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: ${props => props.fill * 100}%;
        background: ${props => (props.holding ? "rgba(255, 179, 71, 0.4)" : "rgba(92, 196, 122, 0.22)")};
        transition: width 0.25s linear;
    }
    span {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: ${SP[2]}px;
    }
`;

// full-screen dim with a card in the middle
export const Overlay = styled.div`
    ${uiFont}
    position: fixed;
    inset: 0;
    z-index: 80;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 12px;
    background: rgba(8, 9, 12, 0.72);
    backdrop-filter: blur(3px);
    color: ${T.text};
`;

export const Card = styled.div`
    ${panelCss}
    animation: ${pop} 0.25s ease-out;
    width: 100%;
    max-width: min(92vw, 460px);
    max-height: 92vh;
    overflow: auto;
    padding: 26px 28px 24px;
    border-radius: 18px;
    font-size: 14px;
    h1 {
        ${displayPlain}
        margin: 0 0 6px;
        font-size: 34px;
        font-weight: 600;
        letter-spacing: 0.005em;
        line-height: 1.1;
    }
    h2 {
        ${displayPlain}
        margin: 0 0 8px;
        font-size: 22px;
        font-weight: 600;
        line-height: 1.2;
    }
    p {
        color: ${T.text};
        margin: 0 0 8px;
    }
    @media (max-width: 560px) {
        padding: 22px 18px 20px;
    }
`;

export const LevelGrid = styled.div`
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin: 14px 0;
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
    border-radius: 12px;
    padding: 11px 14px;
    cursor: ${props => (props.locked ? "default" : "pointer")};
    opacity: ${props => (props.locked ? 0.4 : 1)};
    transition: border-color 0.15s, background 0.15s;
    &:hover {
        border-color: ${props => (props.locked ? T.line : T.lamp)};
        background: ${props => (props.locked ? T.plate : T.plateHi)};
    }
    b {
        font-size: 14.5px;
    }
`;

export const Faces = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(118px, 1fr));
    gap: 8px;
    margin-top: 10px;
`;

export const FaceCard = styled.div<{ seen: boolean }>`
    background: ${T.plate};
    border: 1px solid ${props => (props.seen ? "#5a4526" : T.line)};
    border-radius: 12px;
    padding: 8px 10px;
    text-align: center;
    font-size: 11.5px;
    line-height: 1.45;
    color: ${props => (props.seen ? "#cfd5dd" : T.dim)};
    b {
        color: ${props => (props.seen ? T.text : T.muted)};
        font-size: 12.5px;
    }
    .face {
        font-size: ${props => (props.seen ? "26px" : "22px")};
        filter: ${props => (props.seen ? "none" : "grayscale(1) brightness(0.5)")};
    }
`;

// notifications live on the roof of the building: one line, the newest message
export const Toasts = styled.div`
    position: fixed;
    left: 50%;
    transform: translateX(-50%);
    width: min(560px, calc(100vw - 600px));
    min-width: 330px;
    /* the roof stands on the building: 95vh minus the height of the building, a little above */
    top: calc(var(--roof-top, 70px) + 3px);
    z-index: 70;
    display: flex;
    flex-direction: column;
    align-items: center;
    pointer-events: none;
    & > *:not(:last-child) {
        display: none;
    }
    @media (max-width: 820px) {
        width: calc(100vw - 28px);
        min-width: 0;
        top: 86px;
    }
`;

export const Toast = styled.div<{ tone: string }>`
    ${uiFont}
    animation: ${slideIn} 4.5s ease-in-out forwards;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.4;
    color: ${T.text};
    padding: 4px 14px 4px 12px;
    border-radius: 8px;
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
        font-size: 12.5px;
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
    font-size: 32px;
    letter-spacing: 6px;
    margin: 8px 0;
    color: ${T.lamp};
    text-shadow: 0 0 12px ${T.lampGlow};
`;

// phone only: the key numbers stay in view at the top while the page scrolls
export const MiniBar = styled.div`
    display: none;
    @media (max-width: 820px) {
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

// phone: the bar at the bottom (shop, faces, ...) and the sheet that slides over it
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
    background: rgba(15, 17, 21, 0.97);
    border-top: 1px solid ${T.line};
    color: ${T.text};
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

const glow = keyframes`
    from { box-shadow: 0 0 0 0 rgba(255, 179, 71, 0.7); }
    to { box-shadow: 0 0 0 8px rgba(255, 179, 71, 0); }
`;

// the shop button lights up and pulses when something can be bought
export const ShopBtn = styled(Btn)<{ ready: boolean }>`
    position: relative;
    ${props =>
        props.ready
            ? css`
                  color: ${T.lampInk};
                  background: ${T.lamp};
                  border-color: #ffc878;
                  animation: ${glow} 1.4s ease-out infinite;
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

// a power cut: the whole building goes dim, with a grey strip at the top
export const PowerDim = styled.div`
    ${uiFont}
    position: fixed;
    inset: 0;
    z-index: 29;
    background: rgba(5, 8, 20, 0.5);
    pointer-events: none;
    transition: opacity 0.3s;
    div {
        padding: ${SP[2]}px ${SP[3]}px;
        text-align: center;
        font-size: ${FS.sm}px;
        font-weight: 600;
        color: #ffe9a8;
        background: rgba(30, 32, 40, 0.94);
    }
`;
