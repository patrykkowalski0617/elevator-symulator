import React, { useRef } from "react";
import { Sheet } from "./GameStyled";

const CLOSE_PX = 70; // dragged down this far (or flicked down fast), the sheet closes
const FLICK = 0.6; // px per ms

/**
 * The phone's bottom sheet: drag it down to close it (from the handle anywhere, from the list once it is scrolled to the top),
 * or tap the dimmed building above it. It follows the finger and springs back when let go too early.
 */
const SwipeSheet: React.FC<{ onClose: () => void }> = ({ onClose, children }) => {
    const ref = useRef<HTMLDivElement>(null);
    const drag = useRef<{ y: number; t: number; dy: number; on: boolean } | null>(null);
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
            window.setTimeout(onClose, 170);
        } else {
            move(0, true);
        }
    };
    return (
        <>
            {/* the building above the sheet: a tap closes the shop */}
            <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 87, background: "rgba(0, 0, 0, 0.25)" }} />
            <Sheet
                ref={ref}
                onTouchStart={onStart}
                onTouchMove={onMove}
                onTouchEnd={onEnd}
                onTouchCancel={onEnd}
                style={{ overscrollBehavior: "contain" }}
            >
                <div className="grab-zone" style={{ margin: "-8px -12px 0", padding: "8px 12px 0" }}>
                    <div className="grab" />
                </div>
                {children}
            </Sheet>
        </>
    );
};

export default SwipeSheet;
