import React from "react";
import styled from "styled-components";
import { T } from "../game/theme";

// A row of little round lights in the colors of the hall lamps (FloorStyled HallLamp): one for each of the things a
// control holds, the one in use lit amber like a floor indicator. The sounds tab of the catalog puts one in the corner of a tile that plays
// several sounds of one thing, one after another (the cat: a meow, an angry run, a purr).

const Row = styled.span`
    position: absolute;
    top: 6px;
    left: 14px;
    display: flex;
    gap: 5px;
    pointer-events: none;
`;
/* a plain round light, in the colors of the hall lamps: dark when off, amber when lit */
const Dome = styled.i`
    display: block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #4a4f5c;
    transition: background 0.18s, box-shadow 0.18s, opacity 0.18s;
    &[data-on] {
        background: ${T.lamp};
        box-shadow: 0 0 5px 1px ${T.lampGlow}, 0 0 9px 2px ${T.lampGlow};
    }
    /* the moment it is pressed: the bulb flares */
    &[data-on][data-flash] {
        box-shadow: 0 0 7px 2px ${T.lamp}, 0 0 14px 4px ${T.lampGlow};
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
