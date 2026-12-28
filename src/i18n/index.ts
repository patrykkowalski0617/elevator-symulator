// The texts of the game in the player's language.
//
// How it works (as in gettext): the English text written in the code IS the key, every other language is a dictionary (./pl).
//   t("Stage {0}", 3)                                  a text, with places to fill
//   tn(prize, "+{0} coin", "+{0} coins", prize)        a counted text: the language picks the form ("moneta", "monety", "monet")
// Data (the catalog, the upgrades, the jokes...) stays in English and goes through t() where it is SHOWN, never where the game reasons about it.
// The rules for a new text are in CLAUDE.md; i18n.test.ts fails on a text without translation, a stale translation or a text written past t().
import { useEffect, useState } from "react";
import { Lang, LANGS, LANGUAGES, SOURCE_LANG } from "./languages";

export type { Lang };
export { LANGS, LANGUAGES };

const KEY = "lift-lang";

const isLang = (v: unknown): v is Lang => LANGS.indexOf(v as Lang) >= 0;

/** what the player chose last, else the language of the browser, else English */
const initial = (): Lang => {
    try {
        const saved = window.localStorage.getItem(KEY);
        if (isLang(saved)) {
            return saved;
        }
    } catch (e) {
        // private mode: the language of the browser decides
    }
    const browser = ((typeof navigator !== "undefined" && navigator.language) || "").slice(0, 2).toLowerCase();
    return isLang(browser) ? browser : SOURCE_LANG;
};

let lang: Lang = initial();
const listeners: Array<(l: Lang) => void> = [];

export const getLang = (): Lang => lang;

export const setLang = (next: Lang) => {
    lang = next;
    try {
        window.localStorage.setItem(KEY, next);
    } catch (e) {
        // private mode: the choice just is not kept
    }
    document.documentElement.lang = next;
    listeners.forEach(f => f(next));
};

/** the language, and a redraw when it changes */
export const useLang = (): Lang => {
    const [value, setValue] = useState(lang);
    useEffect(() => {
        document.documentElement.lang = lang;
        listeners.push(setValue);
        return () => {
            listeners.splice(listeners.indexOf(setValue), 1);
        };
    }, []);
    return value;
};

const fill = (text: string, args: Array<string | number>): string =>
    args.length ? text.replace(/\{(\d+)\}/g, (all, i) => (args[+i] === undefined ? all : String(args[+i]))) : text;

/** the text in the player's language; {0}, {1}... are filled with `args`. A text with no translation stays in English. */
export const t = (text: string, ...args: Array<string | number>): string => {
    const s = LANGUAGES[lang].dict[text];
    return fill(typeof s === "string" ? s : text, args);
};

/** a text that counts something: `n` decides the form, `args` fill the places (name `n` among them when it is shown) */
export const tn = (n: number, one: string, other: string, ...args: Array<string | number>): string => {
    const language = LANGUAGES[lang];
    const forms = language.dict[other];
    const source = LANGUAGES[SOURCE_LANG].plural(n) === 0 ? one : other;
    return fill(Array.isArray(forms) ? forms[language.plural(n)] : source, args);
};
