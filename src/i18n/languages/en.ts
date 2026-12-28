import { LanguageDef } from "../types";

// the source language: the texts are in the code, so there is no dictionary
export const en: LanguageDef = {
    name: "English",
    dict: {},
    forms: 2,
    plural: n => (n === 1 ? 0 : 1),
    forPointer: (text, pointer) =>
        pointer === "touch"
            ? text
                  .replace(/Right-click/g, "Press and hold")
                  .replace(/right-click/g, "press and hold")
                  .replace(/\bClicks\b/g, "Taps")
                  .replace(/\bclicks\b/g, "taps")
                  .replace(/\bClick\b/g, "Tap")
                  .replace(/\bclick\b/g, "tap")
                  .replace(/\bclicked\b/g, "tapped")
                  .replace(/🖱/g, "👆")
            : pointer === "hybrid"
            ? text.replace(/Right-click/g, "Right-click (or press and hold)").replace(/right-click/g, "right-click (or press and hold)")
            : text
};
