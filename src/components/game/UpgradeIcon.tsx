import React from "react";
import { DoorIcon } from "./DoorIcon";
import { SP, FS } from "./theme";

// The picture of every thing in the shop, in the manner of the perks of a new floor: an emoji, and the game's own doors where the thing
// is about the doors or a car. (Only emoji from the list of src/emoji.tsx: those are the ones with a picture.)
const EMOJI: { [id: string]: string } = {
    coffee: "🛋",
    music: "🎶",
    sensor: "✋",
    maintenance: "🔧",
    parking: "🔀",
    vipkey: "🔑",
    express: "💨",
    indicator: "⬆",
    speed: "⚡",
    engineer: "📟",
    dispatcher: "👀",
    concierge: "🎩"
};

/** a car: the doors with a mark of their own (a plus: one more car; the yellow band of the service elevator) */
const Car: React.FC<{ band?: boolean }> = ({ band }) => (
    <span style={{ position: "relative", display: "inline-flex" }}>
        <DoorIcon size={22} />
        {band ? (
            <i style={{ position: "absolute", left: 0, right: 0, top: "45%", height: 4, background: "#ffd23f" }} />
        ) : (
            <b style={{ position: "absolute", right: -SP[2], bottom: -SP[1], fontSize: FS.md, lineHeight: 1, color: "#ffd23f", textShadow: "0 0 2px #000" }}>+</b>
        )}
    </span>
);

export const UpgradeIcon: React.FC<{ id: string }> = ({ id }) => (
    <span aria-hidden style={{ flex: "none", width: SP[5], display: "inline-flex", justifyContent: "center", alignItems: "center", fontSize: FS.lg, lineHeight: 1 }}>
        {id === "doors" ? <DoorIcon size={22} trim={1} /> : id === "car" ? <Car /> : id === "service" ? <Car band /> : EMOJI[id]}
    </span>
);
