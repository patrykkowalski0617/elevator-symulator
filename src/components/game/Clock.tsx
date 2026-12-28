import React, { useContext } from "react";
import { rushAt } from "../../game/clock";
import { lampsOn } from "../../game/weather";
import { currentWeather } from "../../game/weatherStore";
import { ShaftSlowContext } from "../../context";
import { ClockChip } from "./GameStyled";
import { MoonIcon, SunIcon } from "./icons";
import { BAR, FS, SP } from "./theme";
import { t } from "../../i18n";

/** the time in the building, as in the top bar: red in a rush hour, a moon while it is dark outside (the sky, not the hour); nothing without a clock */
// slim: as tall as the meters next to it (the phone's bar)
export const GameClock: React.FC<{ hour: number; slim?: boolean; scene?: boolean }> = ({ hour, slim, scene }) => {
    // (a scene of the catalog has no weather: its day is 12 hours long)
    const sky = scene ? null : currentWeather();
    if (hour < 0) {
        return null;
    }
    const min = Math.floor(hour * 12) * 5;
    const text = `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
    return (
        <ClockChip
            rush={!!rushAt(hour)}
            title={t("The time in the building. Rush hours: 6-9 and 15-18")}
            style={slim ? { height: BAR.meter, fontSize: FS.sm, padding: `0 ${SP[1] + 2}px` } : undefined}
        >
            <span aria-hidden="true" style={{ marginRight: SP[1], display: "inline-flex" }}>
                {lampsOn(hour, sky ? sky.dayH : undefined) ? <MoonIcon size={slim ? 12 : 15} /> : <SunIcon size={slim ? 12 : 15} />}
            </span>
            {text}
        </ClockChip>
    );
};

/** the same clock over a catalog scene, following the hour of its simulation */
export const SimClock: React.FC = () => {
    const sim = useContext(ShaftSlowContext);
    return <GameClock hour={sim.clockH} scene />;
};
