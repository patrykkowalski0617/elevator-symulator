import React, { useEffect, useRef, useState } from "react";
import styled, { css } from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { Card } from "./GameStyled";
import { BAR, SP, T } from "./theme";
import { uiFont } from "../ui";
import { PAGE } from "../../layers";

// EVERY WINDOW OVER THE GAME is made here: <Popup>, or usePopupGuard for a screen with a look of its own (popupGuard.test.ts guards it).
//
// A window the APP opens comes up in the middle of play: the player is tapping the building, and a tap already on its way must not press
// what has just appeared under the finger. For a moment it takes no presses (they stop at the dim around it, nothing reaches the building
// either). Nothing is grayed out: a thin line fills along the top of the card, and when it is full, it goes and the window answers.
// A window the PLAYER opened (openedBy="player") answers at once: they asked for it. Say nothing and the window is guarded.

export type OpenedBy = "app" | "player";

/** the shortest time a new window takes no presses */
export const GUARD_MS = 800;
/** a press while it is guarded shows the player is still tapping: it waits until the finger has rested this long... */
export const GUARD_QUIET_MS = 450;
/** ...but never longer than this from the moment it came up */
export const GUARD_MAX_MS = 2000;

export const usePopupGuard = (openedBy: OpenedBy = "app") => {
    // null: ready. Otherwise how long the guard still lasts, and which press set it (to start the line again)
    const [guard, setGuard] = useState<{ ms: number; n: number } | null>(openedBy === "player" ? null : { ms: GUARD_MS, n: 0 });
    const since = useRef(Date.now());
    const until = useRef(since.current + GUARD_MS);
    useEffect(() => {
        if (!guard) {
            return undefined;
        }
        const id = window.setTimeout(() => setGuard(null), guard.ms);
        return () => window.clearTimeout(id);
    }, [guard]);
    const onPointerDownCapture = () => {
        if (!guard) {
            return;
        }
        const now = Date.now();
        const end = Math.min(since.current + GUARD_MAX_MS, Math.max(until.current, now + GUARD_QUIET_MS));
        if (end > until.current) {
            until.current = end;
            setGuard({ ms: end - now, n: guard.n + 1 });
        }
    };
    // the dim itself may answer a click (a window that closes by a tap beside it): that waits too
    const onClickCapture = (e: React.MouseEvent) => {
        if (guard) {
            e.stopPropagation();
        }
    };
    return {
        onPointerDownCapture,
        onClickCapture,
        "data-guard": guard ? (guard.n % 2 ? "b" : "a") : undefined,
        style: guard ? ({ "--guard-ms": `${guard.ms}ms` } as React.CSSProperties) : undefined
    };
};

// two of the same: swapping the name is what starts the line from the beginning again
const fillA = keyframes`
    from { background-size: 0% 3px, 100% 100%; }
    to { background-size: 100% 3px, 100% 100%; }
`;
const fillB = keyframes`
    from { background-size: 0% 3px, 100% 100%; }
    to { background-size: 100% 3px, 100% 100%; }
`;
const rise = keyframes`
    from { opacity: 0; transform: translateY(8px) scale(0.97); }
    to { opacity: 1; transform: none; }
`;

/** nothing inside can be pressed or hovered while the window is guarded */
export const guardCss = css`
    &[data-guard] > * {
        pointer-events: none;
    }
`;

// full-screen dim with a card in the middle
// `full`: on a phone it covers the whole screen, bars included (the catalog needs all the room it can get)
// `bare`: a screen with no bar on top (the start screen): on a phone too the card is centered in the whole screen, with no room kept for the bars
const Shade = styled.div<{ full?: boolean; bare?: boolean }>`
    ${guardCss}
    ${uiFont}
    position: fixed;
    inset: 0;
    z-index: ${PAGE.window};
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
                      z-index: ${PAGE.windowFull};
                      padding: env(safe-area-inset-top, 0px) 0 env(safe-area-inset-bottom, 0px);
                      > * {
                          height: 100%;
                          max-width: none !important;
                          border-radius: 0 !important;
                      }
                  `
                : props.bare
                ? css`
                      padding: calc(${SP[3]}px + env(safe-area-inset-top, 0px)) ${SP[3]}px calc(${SP[3]}px + env(safe-area-inset-bottom, 0px));
                  `
                : css`
                      padding: ${BAR.top + SP[2]}px ${SP[3]}px calc(${BAR.bottom + SP[2]}px + env(safe-area-inset-bottom, 0px));
                  `}
        > * {
            max-height: 100% !important;
        }
    }
`;

const line = (name: typeof fillA) => css`
    animation: ${rise} 0.25s ease-out, ${name} var(--guard-ms) linear both;
`;

const PopupShade = styled(Shade)`
    &[data-guard] > ${Card} {
        background-image: linear-gradient(${T.lamp}, ${T.lamp}), linear-gradient(180deg, rgba(28, 31, 37, 0.97), rgba(20, 22, 27, 0.97));
        background-repeat: no-repeat;
        background-position: left top, left top;
    }
    &[data-guard="a"] > ${Card} {
        ${line(fillA)}
    }
    &[data-guard="b"] > ${Card} {
        ${line(fillB)}
    }
`;

type PopupProps = React.HTMLAttributes<HTMLDivElement> & {
    /** who brought it up; left out: the app (guarded) */
    openedBy?: OpenedBy;
    /** how dark the building behind it is */
    dim?: number;
    /** on a phone over the whole screen, bars included */
    full?: boolean;
    /** a screen with no bar on top */
    bare?: boolean;
};

export const Popup: React.FC<PopupProps> = ({ openedBy, dim, style, children, ...rest }) => {
    const guard = usePopupGuard(openedBy);
    return (
        <PopupShade {...rest} {...guard} style={{ ...(dim === undefined ? {} : { background: `rgba(8,9,12,${dim})` }), ...style, ...guard.style }}>
            {children}
        </PopupShade>
    );
};
