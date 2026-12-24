import React from "react";
import { EMOJI_DATA } from "./emojiData";

// Every emoji of the game is drawn from OpenMoji (CC BY-SA 4.0, https://openmoji.org, see public/emoji/CREDITS.txt) instead of the font of the device,
// so it looks the same everywhere. The colors are warmed up by a CSS filter on img.emo (index.css); the SVG files are not changed.
// How: this file replaces React.createElement once, at the start. A string child with an emoji from the list below becomes
// text + <img class="emo"> + text. Nothing else in the game has to know about it: new text with a listed emoji just works.
// A new emoji needs its file in public/emoji (OpenMoji: color/svg/<CODEPOINTS-UPPERCASE-WITH-DASHES>.svg, lower case here), a line in the list
// and then: node tools/emoji-data.js (it packs the files into src/emojiData.ts: the pictures are inside the bundle, so no head ever comes late).
// Text symbols (the stars, the notes, the triangles, the tick) are not emoji and stay as text.

export const EMOJI: string[] = [
    "\u{1F384}", // 1f384 the weather and the seasons
    "\u{2600}", // 2600 the weather and the seasons
    "\u{2601}", // 2601 the weather and the seasons
    "\u{1F327}", // 1f327 the weather and the seasons
    "\u{26C8}", // 26c8 the weather and the seasons
    "\u{1F32B}", // 1f32b the weather and the seasons
    "\u{1F328}", // 1f328 the weather and the seasons
    "\u{1F976}", // 1f976 the weather and the seasons
    "\u{1F3DC}", // 1f3dc the weather and the seasons
    "\u{1F326}", // 1f326 the weather and the seasons
    "\u{1F30A}", // 1f30a the weather and the seasons
    "\u{2744}", // 2744 the weather and the seasons
    "\u{1F338}", // 1f338 the weather and the seasons
    "\u{1F342}", // 1f342 the weather and the seasons
    "\u{1F334}", // 1f334 the weather and the seasons
    "\u{1F3AD}", // 1f3ad
    "\u{1F4B5}", // 1f4b5 the money of the game
    "\u{1F4B8}", // money with wings: drawn as the same banknote (MONEY)
    "\u{1F62E}\u{200D}\u{1F4A8}", // 1f62e-200d-1f4a8
    "\u{23F3}", // 23f3
    "\u{23F8}", // 23f8
    "\u{261D}", // 261d
    "\u{26A1}", // 26a1
    "\u{26D4}", // 26d4
    "\u{2705}", // 2705
    "\u{2708}", // 2708
    "\u{270B}", // 270b
    "\u{2728}", // 2728
    "\u{274C}", // 274c
    "\u{2753}", // 2753
    "\u{2757}", // 2757
    "\u{2764}", // 2764
    "\u{2B06}", // 2b06
    "\u{1F195}", // 1f195
    "\u{1F305}", // 1f305
    "\u{1F307}", // 1f307
    "\u{1F331}", // 1f331
    "\u{1F36D}", // 1f36d
    "\u{1F388}", // 1f388
    "\u{1F389}", // 1f389
    "\u{1F3A9}", // 1f3a9
    "\u{1F3B6}", // 1f3b6
    "\u{1F3C6}", // 1f3c6
    "\u{1F3D7}", // 1f3d7
    "\u{1F3EA}", // 1f3ea
    "\u{1F415}", // 1f415
    "\u{1F426}", // 1f426
    "\u{1F440}", // 1f440
    "\u{1F441}", // 1f441
    "\u{1F446}", // 1f446
    "\u{1F447}", // 1f447
    "\u{1F449}", // 1f449
    "\u{1F44B}", // 1f44b
    "\u{1F44D}", // 1f44d
    "\u{1F495}", // 1f495
    "\u{1F4A1}", // 1f4a1
    "\u{1F4A2}", // 1f4a2
    "\u{1F4A4}", // 1f4a4
    "\u{1F4A6}", // 1f4a6
    "\u{1F4A8}", // 1f4a8
    "\u{1F4AB}", // 1f4ab
    "\u{1F4AC}", // 1f4ac
    "\u{1F4B0}", // 1f4b0
    "\u{1F4BC}", // 1f4bc
    "\u{1F4CB}", // 1f4cb
    "\u{1F4D3}", // 1f4d3
    "\u{1F4DF}", // 1f4df
    "\u{1F4E6}", // 1f4e6
    "\u{1F4F7}", // 1f4f7
    "\u{1F500}", // 1f500
    "\u{1F50A}", // 1f50a
    "\u{1F50B}", // 1f50b
    "\u{1F50C}", // 1f50c
    "\u{1F511}", // 1f511
    "\u{1F514}", // 1f514
    "\u{1F525}", // 1f525
    "\u{1F527}", // 1f527
    "\u{1F528}", // 1f528
    "\u{1F54A}", // 1f54a
    "\u{1F590}", // 1f590
    "\u{1F5B1}", // 1f5b1
    "\u{1F600}", // 1f600
    "\u{1F603}", // 1f603
    "\u{1F604}", // 1f604
    "\u{1F605}", // 1f605
    "\u{1F606}", // 1f606
    "\u{1F607}", // 1f607
    "\u{1F609}", // 1f609
    "\u{1F60A}", // 1f60a
    "\u{1F60B}", // 1f60b
    "\u{1F60C}", // 1f60c
    "\u{1F60E}", // 1f60e
    "\u{1F60F}", // 1f60f
    "\u{1F610}", // 1f610
    "\u{1F611}", // 1f611
    "\u{1F612}", // 1f612
    "\u{1F613}", // 1f613
    "\u{1F615}", // 1f615
    "\u{1F617}", // 1f617
    "\u{1F61C}", // 1f61c
    "\u{1F61E}", // 1f61e
    "\u{1F61F}", // 1f61f
    "\u{1F620}", // 1f620
    "\u{1F621}", // 1f621
    "\u{1F622}", // 1f622
    "\u{1F624}", // 1f624
    "\u{1F628}", // 1f628
    "\u{1F62C}", // 1f62c
    "\u{1F62D}", // 1f62d
    "\u{1F62E}", // 1f62e
    "\u{1F631}", // 1f631
    "\u{1F632}", // 1f632
    "\u{1F633}", // 1f633
    "\u{1F634}", // 1f634
    "\u{1F635}", // 1f635
    "\u{1F642}", // 1f642
    "\u{1F644}", // 1f644
    "\u{1F6A8}", // 1f6a8
    "\u{1F6AA}", // 1f6aa
    "\u{1F6CB}", // 1f6cb
    "\u{1F6D2}", // 1f6d2
    "\u{1F6E0}", // 1f6e0
    "\u{1F6F8}", // 1f6f8
    "\u{1F914}", // 1f914
    "\u{1F917}", // 1f917
    "\u{1F922}", // 1f922
    "\u{1F923}", // 1f923
    "\u{1F927}", // 1f927
    "\u{1F92B}", // 1f92b
    "\u{1F92C}", // 1f92c
    "\u{1F938}", // 1f938
    "\u{1F970}", // 1f970
    "\u{1F971}", // 1f971
    "\u{1F975}", // 1f975
    "\u{1F987}", // 1f987
    "\u{1F9CD}", // 1f9cd
    "\u{1F9F0}", // 1f9f0
    "\u{1FA99}", // 1fa99
    "\u{1FA9F}", // 1fa9f
    "\u{1FAB4}", // 1fab4
];

// the money is one picture everywhere: the green dollar banknote (the money bag, the coin and the flying money are drawn as it too)
const MONEY = ["1f4b0", "1fa99", "1f4b8"];
export const emojiFile = (e: string) => {
    const f = Array.from(e.replace(/\uFE0F/g, ""))
        .map(c => (c.codePointAt(0) as number).toString(16))
        .join("-");
    return MONEY.indexOf(f) >= 0 ? "1f4b5" : f;
};

const BASE = (process.env.PUBLIC_URL || "") + "/emoji/";
/** the picture of an emoji file name ("1f525", or "own-bird" for our own drawings): a data URI from the bundle, the file as the fallback */
export const emojiSrc = (name: string) => EMOJI_DATA[name] || BASE + name.replace(/^own-/, "own/") + ".svg";
// an emoji (with an optional variation selector), also several joined with the zero width joiner
const RE = new RegExp("(" + EMOJI.map(e => e.replace(/\uFE0F/g, "")).map(e => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\uFE0F?").join("|") + ")", "g");
const QUICK = /[\u2190-\u2BFF\uD83C-\uD83E]/;
const SKIP: { [tag: string]: boolean } = { title: true, option: true, textarea: true, style: true, script: true, text: true };

const known: { [e: string]: boolean } = {};
EMOJI.forEach(e => (known[e.replace(/\uFE0F/g, "")] = true));

// The same texts come again and again (the faces, the bubbles: every picture of the building draws them anew): what a text becomes is kept,
// so the long pattern of all the emoji runs once per text, not with every frame. A React element can be used again and again: it is a description.
const made = new Map<string, any>();
const MADE_MAX = 4000;
export const emojify = (create: (...a: any[]) => any, s: string): any => {
    if (!QUICK.test(s)) return s;
    const old = made.get(s);
    if (old !== undefined) return old;
    const out = emojifyNow(create, s);
    if (made.size >= MADE_MAX) made.clear();
    made.set(s, out);
    return out;
};
const emojifyNow = (create: (...a: any[]) => any, s: string): any => {
    const parts = s.split(RE);
    if (parts.length < 2) return s;
    const kids = parts
        .map((p, i) =>
            i % 2 === 1 && known[p.replace(/\uFE0F/g, "")]
                ? create("img", { className: "emo", src: emojiSrc(emojiFile(p)), alt: p, draggable: false })
                : p
        )
        .filter(p => p !== "");
    return create(React.Fragment, null, ...kids);
};

const kept: HTMLImageElement[] = [];
let installed = false;
export const installEmoji = () => {
    if (installed) return;
    installed = true;
    const create = React.createElement as any;
    (React as any).createElement = function(type: any, props: any, ...children: any[]) {
        if (typeof type === "string" && SKIP[type]) return create(type, props, ...children);
        for (let i = 0; i < children.length; i++) {
            if (typeof children[i] === "string") children[i] = emojify(create, children[i]);
        }
        return create(type, props, ...children);
    };
    // decode them all once and keep them, so no picture has to be decoded when a person appears
    if (typeof Image !== "undefined") {
        Object.keys(EMOJI_DATA).forEach(k => {
            const img = new Image();
            img.src = EMOJI_DATA[k];
            kept.push(img);
            if (img.decode) img.decode().catch(() => undefined);
        });
    }
};

// the first import of the app (index.tsx) runs this, before any component exists
installEmoji();
