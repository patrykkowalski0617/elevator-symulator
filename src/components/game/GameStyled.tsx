import styled, { css, keyframes } from "styled-components";

const pop = keyframes`
    from { opacity: 0; transform: translateY(8px) scale(0.96); }
    to { opacity: 1; transform: none; }
`;

const fade = keyframes`
    0% { opacity: 0; transform: translateY(8px); }
    10%, 85% { opacity: 1; transform: none; }
    100% { opacity: 0; transform: translateY(-6px); }
`;

const panelCss = css`
    background: rgba(24, 24, 28, 0.92);
    color: #eee;
    border: 1px solid #3a3a42;
    border-radius: 10px;
    padding: 10px 12px;
    font-family: -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 13px;
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
`;

// left column: how the game is going
export const Hud = styled.div`
    ${panelCss}
    position: fixed;
    left: 14px;
    top: 62px;
    width: 236px;
    z-index: 50;
    /* taller than the window: scroll inside the panel */
    max-height: calc(100vh - 76px);
    overflow-y: auto;
    @media (max-width: 1180px) {
        max-height: calc((100vh - 76px) / 0.82);
        transform: scale(0.82);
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

// right column: shop and cars
export const SidePanel = styled.div`
    ${panelCss}
    position: fixed;
    right: 14px;
    top: 62px;
    width: 250px;
    z-index: 50;
    /* taller than the window: scroll inside the panel */
    max-height: calc(100vh - 76px);
    overflow-y: auto;
    @media (max-width: 1180px) {
        max-height: calc((100vh - 76px) / 0.82);
        transform: scale(0.82);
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
    font-weight: 700;
    font-size: 15px;
    margin-bottom: 6px;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
`;

export const Small = styled.div`
    font-size: 11.5px;
    color: #aaa;
    line-height: 1.35;
`;

export const Row = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin: 4px 0;
`;

export const Meter = styled.div`
    height: 10px;
    border-radius: 6px;
    background: #38383f;
    overflow: hidden;
    margin: 3px 0 6px;
`;

export const MeterFill = styled.div<{ pct: number; color: string }>`
    height: 100%;
    width: ${props => Math.max(0, Math.min(100, props.pct))}%;
    background: ${props => props.color};
    transition: width 0.3s, background 0.3s;
`;

export const Btn = styled.button<{ primary?: boolean; small?: boolean }>`
    font: inherit;
    cursor: pointer;
    color: ${props => (props.primary ? "#1d1300" : "#eee")};
    background: ${props => (props.primary ? "#ffb347" : "#33333b")};
    border: 1px solid ${props => (props.primary ? "#ffb347" : "#4a4a55")};
    border-radius: 7px;
    padding: ${props => (props.small ? "3px 8px" : "8px 16px")};
    font-size: ${props => (props.small ? "12px" : "14px")};
    font-weight: 600;
    &:hover:not(:disabled) {
        filter: brightness(1.15);
    }
    &:disabled {
        opacity: 0.45;
        cursor: default;
    }
    &:focus {
        outline: none;
    }
`;

export const Shop = styled.div`
    margin-top: 8px;
`;

export const ShopItem = styled.button<{ affordable: boolean }>`
    display: block;
    width: 100%;
    text-align: left;
    font: inherit;
    cursor: ${props => (props.affordable ? "pointer" : "default")};
    color: #eee;
    background: #2c2c33;
    border: 1px solid ${props => (props.affordable ? "#ffb347" : "#3c3c45")};
    border-radius: 7px;
    padding: 5px 8px;
    margin: 4px 0;
    opacity: ${props => (props.affordable ? 1 : 0.55)};
    &:focus {
        outline: none;
    }
`;

export const CarChip = styled.button<{ fill: number; holding: boolean }>`
    position: relative;
    overflow: hidden;
    font: inherit;
    font-size: 12px;
    color: #eee;
    cursor: pointer;
    background: #2c2c33;
    border: 1px solid ${props => (props.holding ? "#ffb347" : "#444")};
    border-radius: 7px;
    padding: 4px 8px;
    margin: 0 4px 4px 0;
    &::before {
        content: "";
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: ${props => props.fill * 100}%;
        background: ${props =>
            props.holding ? "rgba(255, 179, 71, 0.55)" : "rgba(120, 200, 140, 0.35)"};
        transition: width 0.25s linear;
    }
    span {
        position: relative;
    }
    &:focus {
        outline: none;
    }
`;

// full-screen dim with a card in the middle
export const Overlay = styled.div`
    position: fixed;
    inset: 0;
    z-index: 80;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(10, 10, 14, 0.72);
    font-family: -apple-system, "Segoe UI", Roboto, sans-serif;
    color: #eee;
`;

export const Card = styled.div`
    ${panelCss}
    animation: ${pop} 0.25s ease-out;
    max-width: min(92vw, 640px);
    max-height: 90vh;
    overflow: auto;
    padding: 20px 24px;
    font-size: 14px;
    h1 {
        margin: 0 0 4px;
        font-size: 24px;
    }
    h2 {
        margin: 0 0 8px;
        font-size: 18px;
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
    font: inherit;
    text-align: left;
    color: #eee;
    background: #2a2a31;
    border: 1px solid #44444e;
    border-radius: 9px;
    padding: 10px 12px;
    cursor: ${props => (props.locked ? "default" : "pointer")};
    opacity: ${props => (props.locked ? 0.4 : 1)};
    &:hover {
        border-color: ${props => (props.locked ? "#44444e" : "#ffb347")};
    }
    &:focus {
        outline: none;
    }
`;

export const Faces = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(118px, 1fr));
    gap: 8px;
    margin-top: 10px;
`;

export const FaceCard = styled.div<{ seen: boolean }>`
    background: #2a2a31;
    border: 1px solid ${props => (props.seen ? "#ffb347" : "#3c3c45")};
    border-radius: 8px;
    padding: 6px 8px;
    text-align: center;
    font-size: 11px;
    color: ${props => (props.seen ? "#eee" : "#999")};
    .face {
        font-size: ${props => (props.seen ? "26px" : "22px")};
        filter: ${props => (props.seen ? "none" : "grayscale(1) brightness(0.5)")};
    }
`;

// messages live in the bottom-left corner, away from the shafts
export const Toasts = styled.div`
    position: fixed;
    left: 14px;
    bottom: 16px;
    width: 236px;
    z-index: 70;
    @media (max-width: 820px) {
        left: 8px;
        right: 8px;
        /* only the roof is under it: one line, the newest message */
        top: 54px;
        bottom: auto;
        width: auto;
        font-size: 12px;
        & > *:not(:last-child) {
            display: none;
        }
    }
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
    pointer-events: none;
`;

export const Toast = styled.div<{ tone: string }>`
    animation: ${fade} 4s ease-in-out forwards;
    font-family: -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 14px;
    font-weight: 600;
    color: #fff;
    padding: 7px 12px;
    border-radius: 12px;
    font-size: 13px;
    @media (max-width: 820px) {
        font-size: 12px;
        padding: 5px 10px;
    }
    background: ${props =>
        props.tone === "bad"
            ? "rgba(170, 50, 50, 0.92)"
            : props.tone === "vip"
            ? "rgba(190, 140, 20, 0.95)"
            : props.tone === "face"
            ? "rgba(70, 80, 170, 0.95)"
            : props.tone === "surge"
            ? "rgba(200, 90, 20, 0.95)"
            : "rgba(50, 120, 70, 0.92)"};
`;

export const Banner = styled.div`
    padding: 6px 12px;
    border-radius: 12px;
    background: rgba(200, 90, 20, 0.95);
    color: #fff;
    font-family: -apple-system, "Segoe UI", Roboto, sans-serif;
    font-weight: 700;
    letter-spacing: 0.5px;
    text-align: center;
    pointer-events: none;
`;

export const Stars = styled.div`
    font-size: 34px;
    letter-spacing: 6px;
    margin: 8px 0;
`;

// phone only: the key numbers stay in view at the top while the page scrolls
export const MiniBar = styled.div`
    display: none;
    @media (max-width: 820px) {
        display: block;
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        z-index: 85;
        padding: 6px 10px 5px;
        background: #18181c;
        border-bottom: 1px solid #3a3a42;
        color: #eee;
        font-family: -apple-system, "Segoe UI", Roboto, sans-serif;
        font-size: 12px;
    }
`;

export const MiniRow = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
`;

// phone: the bar at the bottom (shop, faces, ...) and the sheet that slides over it
export const Bar = styled.div`
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    height: 56px;
    z-index: 86;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 10px;
    background: rgba(24, 24, 28, 0.97);
    border-top: 1px solid #3a3a42;
    font-family: -apple-system, "Segoe UI", Roboto, sans-serif;
    color: #eee;
`;

export const Sheet = styled.div`
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 88;
    max-height: 66vh;
    overflow: auto;
    padding: 14px 14px 18px;
    background: rgba(24, 24, 28, 0.98);
    border-top: 1px solid #4a4a55;
    border-radius: 16px 16px 0 0;
    box-shadow: 0 -8px 30px rgba(0, 0, 0, 0.5);
    font-family: -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 13px;
    color: #eee;
    animation: ${pop} 0.2s ease-out;
`;

const glow = keyframes`
    from { box-shadow: 0 0 0 0 rgba(255, 179, 71, 0.8); }
    to { box-shadow: 0 0 0 7px rgba(255, 179, 71, 0); }
`;

// the shop button lights up and pulses when something can be bought
export const ShopBtn = styled(Btn)<{ ready: boolean }>`
    ${props =>
        props.ready
            ? css`
                  color: #1d1300;
                  background: #ffb347;
                  border-color: #ffb347;
                  animation: ${glow} 1.1s ease-out infinite;
              `
            : ""}
`;

const alarmBlink = keyframes`
    from { background: #8c0f0a; }
    to { background: #e0261b; }
`;

// the fire alarm: a red strip across the top of the screen
export const AlarmBanner = styled.div`
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 30;
    padding: 3px 8px;
    text-align: center;
    font: 700 11px/14px Arial, sans-serif;
    letter-spacing: 0.08em;
    color: #fff;
    animation: ${alarmBlink} 0.5s ease-in-out infinite alternate;
    pointer-events: none;
`;

// a power cut: the whole building goes dim, with a grey strip at the top
export const PowerDim = styled.div`
    position: fixed;
    inset: 0;
    z-index: 29;
    background: rgba(5, 8, 20, 0.5);
    pointer-events: none;
    transition: opacity 0.3s;
    div {
        padding: 3px 8px;
        text-align: center;
        font: 700 11px/14px Arial, sans-serif;
        letter-spacing: 0.08em;
        color: #ffe9a8;
        background: rgba(40, 40, 50, 0.9);
    }
`;
