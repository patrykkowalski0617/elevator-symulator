import React from "react";
import { keyframes as scKeyframes, createGlobalStyle, Keyframes } from "styled-components";

// Every @keyframes of the game goes into the page at the start, not on its first use.
// styled-components writes a keyframes rule the first time a component that uses it is drawn, and a new @keyframes in the page makes the
// browser work out the styles of every animated element again: on a slow phone that is a tenth of a second, a visible jerk, every time
// somebody new walks in with a mood or a thing nobody had before. Defined through this keyframes (the same function as styled-components'),
// they are all known from the start and KeyframesUpFront (in App) writes them once, while the page loads.
const made: Keyframes[] = [];

export const keyframes = ((...args: Parameters<typeof scKeyframes>) => {
    const k = scKeyframes(...args);
    made.push(k);
    return k;
}) as typeof scKeyframes;

let UpFront: React.ComponentType | null = null;

/** writes every keyframes defined so far into the page (a rule that matches nothing names them all) */
export const KeyframesUpFront: React.FC = () => {
    if (!UpFront) {
        const names: (Keyframes | string)[] = [];
        made.forEach((k, i) => {
            if (i) {
                names.push(", ");
            }
            names.push(k);
        });
        UpFront = createGlobalStyle`
            html[data-keyframes-up-front] {
                animation-name: ${names};
            }
        `;
    }
    return <UpFront />;
};
