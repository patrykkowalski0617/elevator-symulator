import React, { useContext } from "react";
import { ShaftContext } from "../../context";
import { ClockPlate } from "../floor/FloorStyled";
import { rushAt } from "../../game/game";

const two = (n: number) => (n < 10 ? "0" : "") + n;

/** the clock on the wall of the top floor */
const WallClock: React.FC<{ at: number }> = ({ at }) => {
    const { sim } = useContext(ShaftContext);
    if (sim.clockH < 0) {
        return null;
    }
    const total = Math.floor(sim.clockH * 12) * 5; // minutes, in steps of five
    return (
        <ClockPlate at={at} rush={!!rushAt(sim.clockH)} title="Rush hours: 6-9 and 15-18">
            {two(Math.floor(total / 60) % 24)}:{two(total % 60)}
        </ClockPlate>
    );
};

export default WallClock;
