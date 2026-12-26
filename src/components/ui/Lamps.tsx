import React from "react";
import styled from "styled-components";
import { T } from "../game/theme";

// A row of little hall lamps (the domes that hang under the ceiling of every floor, FloorStyled HallLamp): one lamp for each of the things a
// control holds, the one in use lit amber like a floor indicator. The sounds tab of the catalog puts one in the corner of a tile that plays
// several sounds of one thing, one after another (the cat: a meow, an angry run, a purr).

const Row = styled.span`
    position: absolute;
    top: 0;
    left: 14px;
    display: flex;
    gap: 5px;
    pointer-events: none;
`;
const Dome = styled.i`
    position: relative;
    display: block;
    width: 12px;
    height: 8px;
    box-sizing: border-box;
    /* a dome on a small gray mount, as the lamps of the building */
    border-top: 2px solid #6b7280;
    border-radius: 0 0 6px 6px;
    background: #4a4f5c;
    transition: background 0.18s, box-shadow 0.18s, opacity 0.18s;
    /* the shine on the glass, as on the lamps of the building */
    &::before {
        content: "";
        position: absolute;
        left: 3px;
        bottom: 1px;
        width: 3px;
        height: 2px;
        border-radius: 2px;
        background: rgba(255, 255, 255, 0.35);
    }
    &[data-on] {
        background: ${T.lamp};
        box-shadow: 0 0 5px 1px ${T.lampGlow}, 0 3px 9px 2px ${T.lampGlow};
    }
    /* the moment it is pressed: the bulb flares */
    &[data-on][data-flash] {
        box-shadow: 0 0 7px 2px ${T.lamp}, 0 4px 14px 4px ${T.lampGlow};
    }
    /* a sound not heard in the game yet: an empty socket */
    &[data-off] {
        opacity: 0.35;
    }
`;

/**
 * `count` lamps; `on` is the one lit (none: -1), `flash` makes it flare for the moment it is pressed, `dark` marks the ones not in use
 * (not discovered yet). It sits in the top left corner of a box that is `position: relative`.
 */
export const LampRow: React.FC<{ count: number; on: number; flash?: boolean; dark?: boolean[] }> = ({ count, on, flash, dark }) => (
    <Row aria-hidden>
        {Array.from({ length: count }, (_, i) => (
            <Dome key={i} data-on={i === on ? "" : undefined} data-flash={i === on && flash ? "" : undefined} data-off={dark && dark[i] ? "" : undefined} />
        ))}
    </Row>
);
