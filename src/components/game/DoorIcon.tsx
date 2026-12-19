import React from "react";

// The elevator doors of the game as an icon: the steel jamb round the opening and two leaves of brushed steel with the seam between
// them, drawn with the same colors as ShaftStyled (DoorFrame, Leaf). `trim` is the metal trim of the faster door operators
// (0 none, 1 silver, 2 bright, 3 gold), the same as on the doors of the building.
const TRIM = ["", "#aab4be", "#dde3e8", "#ffd27a"];

const leaf = (left: boolean, trim: number): React.CSSProperties => ({
    position: "absolute",
    top: "0",
    bottom: "0",
    [left ? "left" : "right"]: "0",
    width: "50%",
    boxSizing: "border-box",
    background: `linear-gradient(${left ? 90 : 270}deg, rgba(110, 118, 126, 0.9), rgba(190, 198, 206, 0.6) 55%, rgba(160, 168, 176, 0.75))`,
    borderRight: left ? "1px solid rgba(20, 24, 30, 0.7)" : undefined,
    borderLeft: left ? undefined : "1px solid rgba(20, 24, 30, 0.7)",
    borderTop: trim ? `2px solid ${TRIM[Math.min(3, trim)]}` : undefined
});

export const DoorIcon: React.FC<{ size?: number; trim?: number }> = ({ size = 34, trim = 0 }) => (
    <span
        aria-hidden
        style={{
            position: "relative",
            display: "inline-block",
            width: size * 0.62,
            height: size,
            boxSizing: "border-box",
            background: "#1d2026",
            border: "solid rgba(88, 95, 103, 0.95)",
            borderWidth: "2px 2px 0 2px",
            borderTopColor: "rgba(170, 177, 184, 0.95)",
            boxShadow: "inset 0 0 0 1px rgba(0, 0, 0, 0.35)",
            verticalAlign: "middle"
        }}
    >
        <i style={leaf(true, trim)} />
        <i style={leaf(false, trim)} />
    </span>
);
