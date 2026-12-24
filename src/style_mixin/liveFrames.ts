import { RefObject, useLayoutEffect } from "react";

// Walks whose keyframes are made on the spot (the gardener's and the cleaner's routes, the gardener's can and the water) are played with the
// Web Animations API (element.animate), not with a new @keyframes rule: a new rule in the page makes the browser work out the styles of every
// animated element again, a tenth of a second on a slow phone, so the picture jerked whenever one of them set out.
// They keep the rules of the CSS animations they replace: the same keyframes, the same clock (fill both), and they stop with the game
// (html[data-frozen], see setSceneFrozen in scenes.tsx), except in the small buildings of the catalog, which go on playing.

const live = new Set<Animation>();
let watching: MutationObserver | null = null;

const frozenNow = () => document.documentElement.hasAttribute("data-frozen");

// what the CSS freeze (BuildingStyled) stops: whatever is in the building of the game, not in a building of the catalog
const freezes = (a: Animation): boolean => {
    const effect = a.effect as KeyframeEffect | null;
    const target = effect ? (effect.target as Element | null) : null;
    return !!target && !!target.closest("[data-building]:not([data-demo])");
};

const sync = () => {
    const frozen = frozenNow();
    live.forEach(a => {
        if (!freezes(a)) {
            return;
        }
        if (frozen && a.playState === "running") {
            a.pause();
        } else if (!frozen && a.playState === "paused") {
            a.play();
        }
    });
};

const watch = () => {
    if (watching || typeof MutationObserver === "undefined") {
        return;
    }
    watching = new MutationObserver(sync);
    watching.observe(document.documentElement, { attributes: true, attributeFilter: ["data-frozen"] });
};

/** a keyframe of a CSS rule ("12.500% { left: ...; }") written as one for element.animate: the percent as an offset of 0..1 */
export type LiveFrame = Keyframe & { offset: number };

/**
 * Keyframes as CSS reads them: a percent outside 0..100 % is dropped, and two at the same percent are one (the later one wins where they
 * set the same property). The timing function of a CSS animation applies between every two keyframes: here it is set on each of them.
 */
export const cssLikeFrames = (frames: LiveFrame[], easing: string): Keyframe[] => {
    const at = new Map<number, Keyframe>();
    frames.forEach(f => {
        if (!(f.offset >= 0 && f.offset <= 1)) {
            return;
        }
        at.set(f.offset, { ...(at.get(f.offset) || {}), ...f });
    });
    return Array.from(at.values())
        .sort((a, b) => (a.offset as number) - (b.offset as number))
        .map(f => (easing === "linear" ? f : { ...f, easing }));
};

/** plays the frames on the element of ref for `seconds` (fill both), from the moment it is drawn; again whenever frames or seconds change */
export const useLiveFrames = (ref: RefObject<Element>, frames: LiveFrame[] | null, seconds: number, easing = "linear") => {
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || !frames || typeof (el as Element & { animate?: unknown }).animate !== "function") {
            return;
        }
        watch();
        const a = el.animate(cssLikeFrames(frames, easing), { duration: seconds * 1000, fill: "both", easing: "linear" });
        live.add(a);
        if (frozenNow() && freezes(a)) {
            a.pause();
        }
        return () => {
            live.delete(a);
            a.cancel();
        };
    }, [ref, frames, seconds, easing]);
};
