import React, { useEffect, useRef } from "react";
import { Sheet } from "./GameStyled";
import { BAR, SP, FS, T } from "./theme";
import { PAGE, PANEL } from "../../layers";

const CLOSE_PX = 70; // dragged down this far (or flicked down fast), the sheet closes
const FLICK = 0.6; // px per ms

/**
 * The phone's bottom sheet: drag it down to close it (from the handle anywhere, from the list once it is scrolled to the top),
 * or tap the dimmed building above it. It follows the finger and springs back when let go too early.
 */
const SwipeSheet: React.FC<{ onClose: () => void; title: string; left?: React.ReactNode; right?: React.ReactNode }> = ({ onClose, title, left, right, children }) => {
    const ref = useRef<HTMLDivElement>(null);
    const drag = useRef<{ y: number; t: number; dy: number; on: boolean } | null>(null);
    // the pending close after the slide down: it must not outlive the sheet (a late close would shut the next one that was opened)
    const closing = useRef(0);
    useEffect(() => () => window.clearTimeout(closing.current), []);
    const move = (dy: number, animate: boolean) => {
        const el = ref.current;
        if (el) {
            el.style.transition = animate ? "transform 0.18s ease-out" : "none";
            el.style.transform = dy > 0 ? `translateY(${dy}px)` : "";
        }
    };
    const onStart = (e: React.TouchEvent) => {
        drag.current = { y: e.touches[0].clientY, t: Date.now(), dy: 0, on: false };
    };
    const onMove = (e: React.TouchEvent) => {
        const d = drag.current;
        const el = ref.current;
        if (!d || !el) {
            return;
        }
        const dy = e.touches[0].clientY - d.y;
        // a drag down starts only when the list cannot scroll up any more (or it started on the handle)
        if (!d.on) {
            const onHandle = (e.target as HTMLElement).closest(".grab-zone");
            if (dy > 6 && (onHandle || el.scrollTop <= 0)) {
                d.on = true;
                d.y = e.touches[0].clientY;
                d.t = Date.now();
            }
            return;
        }
        d.dy = Math.max(0, dy);
        move(d.dy, false);
    };
    const onEnd = () => {
        const d = drag.current;
        drag.current = null;
        if (!d || !d.on) {
            return;
        }
        const speed = d.dy / Math.max(1, Date.now() - d.t);
        if (d.dy > CLOSE_PX || speed > FLICK) {
            const el = ref.current;
            move(el ? el.offsetHeight : 400, true);
            closing.current = window.setTimeout(onClose, 170);
        } else {
            move(0, true);
        }
    };
    return (
        <>
            {/* the building above the sheet: a tap closes the shop */}
            {/* (it starts under the bar on top: the bar stays lit, and its pause button shows the game is paused) */}
            <div onClick={onClose} style={{ position: "fixed", top: BAR.top, left: 0, right: 0, bottom: 0, zIndex: PAGE.sheetShade, background: "rgba(0, 0, 0, 0.25)" }} />
            <Sheet
                ref={ref}
                onTouchStart={onStart}
                onTouchMove={onMove}
                onTouchEnd={onEnd}
                onTouchCancel={onEnd}
                style={{ overscrollBehavior: "contain", paddingTop: 0 }}
            >
                {/* the head of the sheet sticks while the list scrolls: the handle, then one low row (left | title in the middle | right) */}
                <div
                    className="grab-zone"
                    style={{
                        position: "sticky",
                        top: 0,
                        zIndex: PANEL.head,
                        margin: `0 -${SP[3]}px ${SP[2]}px`,
                        padding: `${SP[1]}px ${SP[3]}px ${SP[1]}px`,
                        background: "rgba(20, 22, 27, 0.99)",
                        borderBottom: `1px solid ${T.line}`
                    }}
                >
                    <div className="grab" style={{ margin: `0 auto ${SP[1]}px` }} />
                    <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", minHeight: 32 }}>
                        <div style={{ justifySelf: "start", display: "flex", alignItems: "center", gap: SP[2] }}>{left}</div>
                        <b style={{ fontSize: FS.lg, letterSpacing: "0.04em" }}>{title}</b>
                        <div style={{ justifySelf: "end", display: "flex", alignItems: "center", gap: SP[2] }}>{right}</div>
                    </div>
                </div>
                {children}
            </Sheet>
        </>
    );
};

export default SwipeSheet;
