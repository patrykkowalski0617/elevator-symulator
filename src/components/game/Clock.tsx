import React, { useContext } from "react";
import { rushAt } from "../../game/clock";
import { ShaftContext } from "../../context";
import { ClockChip } from "./GameStyled";
import { MoonIcon, SunIcon } from "./icons";
import { SP } from "./theme";

/** the time in the building, as in the top bar: red in a rush hour, a moon after dark; nothing without a clock */
export const GameClock: React.FC<{ hour: number }> = ({ hour }) => {
    if (hour < 0) {
        return null;
    }
    const min = Math.floor(hour * 12) * 5;
    const text = `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
    return (
        <ClockChip rush={!!rushAt(hour)} title="The time in the building. Rush hours: 6-9 and 15-18">
            <span aria-hidden="true" style={{ marginRight: SP[1], display: "inline-flex" }}>
                {hour < 6.3 || hour >= 17.7 ? <MoonIcon size={15} /> : <SunIcon size={15} />}
            </span>
            {text}
        </ClockChip>
    );
};

/** the same clock over a catalog scene, following the hour of its simulation */
export const SimClock: React.FC = () => {
    const { sim } = useContext(ShaftContext);
    return <GameClock hour={sim.clockH} />;
};
