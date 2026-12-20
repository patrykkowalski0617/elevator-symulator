import styled from "styled-components";

// Sits on top of the building and sticks out on both sides. No z-index, so
// people on the top floor stay in front of it.
// compact: the roof of the little tower of the weather preview (a smaller one, in proportion)
export const RoofWrap = styled.div<{ compact?: boolean }>`
    position: absolute;
    left: ${p => (p.compact ? -9 : -30)}px;
    right: ${p => (p.compact ? -9 : -30)}px;
    bottom: calc(100% - 2px);
    height: ${p => (p.compact ? 15 : 30)}px;
    pointer-events: none;
    @media (max-width: 820px) {
        left: -12px;
        right: -12px;
    }
`;

// sloping roof with a hint of tiles
export const RoofShape = styled.div<{ compact?: boolean }>`
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    bottom: ${p => (p.compact ? 3 : 6)}px;
    background: repeating-linear-gradient(
            90deg,
            rgba(0, 0, 0, 0.12) 0 2px,
            transparent 2px 14px
        ),
        linear-gradient(#5b5b66, #3a3a44);
    clip-path: polygon(0 100%, 5% 0, 95% 0, 100% 100%);
`;

// the overhanging edge of the roof
export const Eave = styled.div<{ compact?: boolean }>`
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: ${p => (p.compact ? 4 : 8)}px;
    border-radius: 2px;
    background: linear-gradient(#2c2c33, #1b1b20);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
`;

// snow on the slope: a soft mound with a rounded ridge and a lumpy, uneven lower edge (drawn as a path, not cut by the roof: it lies on the slope and
// sags a little over the sides). The depth is a scale from the ridge: more snow, more of the slope, and the lumps stay lumps
export const RoofSnow = styled.svg`
    position: absolute;
    left: 0;
    right: 0;
    width: 100%;
    top: -1px;
    height: calc(100% - 5px);
    overflow: visible;
    transform-origin: 50% 0;
    transition: transform 1.2s ease-out;
    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
`;
// the rain: a dark, wet sheen over the tiles
export const RoofWet = styled.div`
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(40, 70, 120, 0.5), rgba(60, 100, 150, 0.2));
    transition: opacity 1.2s linear;
`;
// icicles under the eave: a row of small points, as wide as the roof
const ICICLE = encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="12" viewBox="0 0 16 12"><path d="M1,0 L7,0 L4,9 Z M9,0 L14,0 L12,5 Z" fill="#e7f2ff" fill-opacity="0.92"/></svg>'
);
export const Icicles = styled.div<{ compact?: boolean }>`
    position: absolute;
    left: 4%;
    right: 4%;
    bottom: ${p => (p.compact ? -5 : -9)}px;
    height: ${p => (p.compact ? 6 : 12)}px;
    background: url("data:image/svg+xml;utf8,${ICICLE}") repeat-x 0 0 / ${p => (p.compact ? "8px 6px" : "16px 12px")};
    transition: opacity 1.2s linear;
`;
