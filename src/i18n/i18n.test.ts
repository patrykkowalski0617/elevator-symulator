// The guard of the translations: what is missing, what is stale, what was written past t().
import fs from "fs";
import path from "path";
import ts from "typescript";
import { setLang, t, tn } from ".";
import { LANGS, LANGUAGES, SOURCE_LANG } from "./languages";
import { PL_PARTS } from "./pl";
import { CATALOG, CATEGORIES } from "../game/catalog";
import { DEMOS } from "../game/demos";
import { CHATS, JOKES } from "../game/jokes";
import { QUARRELS } from "../game/quarrels";
import { FACE_HINTS } from "../game/faces";
import { DIFFICULTIES, FEE_WORD, UPGRADES } from "../game/game";
import { PICKS } from "../game/runplan";
import { FAMILIES, SEASONS, WEATHERS } from "../game/weather";
import { CONTINENTS } from "../game/countries";
import { PIECES } from "../game/muzak";
import { SOUNDS } from "../game/sound";
import { GROUP_TEXT, TOOLS } from "../game/tools";
import { BEDTIME_NAME } from "../game/bedtime";
import { HOW_BEDTIME, HOW_TO } from "../components/game/Screens";
import { TERMS } from "../components/game/GlossaryPanel";
import { GROUPS, SOUND_NAMES } from "../components/game/SoundsPanel";
import { ABOUT } from "../components/game/VoiceDemo";
import { HOURS, MONTHS, SOURCES } from "../components/game/WeatherPanel";
import { UNSEEN } from "../components/game/CatalogOverlay";
import { OWNER_LINES, REGULARS, SPECIAL_TOAST } from "../components/game/useHeartbeat";
import { GREETINGS, SANTA_DEFAULT, SANTA_SAYS, SAYS } from "../components/stickman/StickMan";
import { CALLS, HOME_LINES, WALL_LINES } from "../components/floor/Happenings";

const SRC = path.join(__dirname, "..");
const TRANSLATIONS = LANGS.filter(l => l !== SOURCE_LANG);

/** the texts kept as data: they go through t() where they are shown. A NEW TABLE OF TEXTS IS ADDED HERE. */
const data = (): string[] => {
    const out: Array<string | undefined> = [BEDTIME_NAME, ...HOW_TO, ...HOW_BEDTIME, ...MONTHS, ...OWNER_LINES, ...REGULARS, ...CALLS, ...HOME_LINES, ...WALL_LINES, ...SANTA_DEFAULT];
    CATEGORIES.forEach(c => out.push(c.name));
    CATALOG.forEach(e => {
        out.push(e.name, e.text, e.where, e.chance, e.hint);
        (e.stages || []).forEach(s => out.push(s.name, s.text));
    });
    Object.values(DEMOS).forEach(d => out.push(d.look, d.task, d.hint && d.hint.text));
    [...JOKES, ...CHATS].forEach(lines => out.push(...lines));
    QUARRELS.forEach(q => out.push(...q.words, ...q.peace));
    Object.values(FACE_HINTS).forEach(f => out.push(f!.name, f!.hint));
    Object.values(DIFFICULTIES).forEach(d => out.push(d.name, d.blurb));
    UPGRADES.forEach(u => out.push(u.name, ...u.levels));
    out.push(...Object.values(FEE_WORD), ...Object.values(GROUP_TEXT), ...Object.values(UNSEEN), ...Object.values(ABOUT), ...Object.values(SPECIAL_TOAST));
    Object.values(TOOLS).forEach(s => out.push(s.effect));
    PICKS.forEach(p => out.push(p.name, p.desc));
    FAMILIES.forEach(f => out.push(f.name));
    SEASONS.forEach(s => out.push(s.name, s.text));
    WEATHERS.forEach(w => out.push(w.name, w.text));
    CONTINENTS.forEach(c => {
        out.push(c.name);
        c.countries.forEach(x => out.push(x.name, x.note));
    });
    PIECES.forEach(p => out.push(p.name, p.about));
    SOUNDS.forEach(s => out.push(SOUND_NAMES[s.id] || s.name.replace(/\s*\(stand-in\)/, "")));
    out.push(...Object.values(SOUND_NAMES));
    GROUPS.forEach(g => out.push(g.title));
    TERMS.forEach(x => out.push(x.name, x.text));
    HOURS.forEach(h => out.push(h[0]));
    SOURCES.forEach(s => out.push(s[1], s[2]));
    [SAYS, SANTA_SAYS, GREETINGS].forEach(table => Object.values(table).forEach(v => out.push(...([] as string[]).concat(v))));
    return out.filter((s): s is string => !!s);
};

const files = (dir: string): string[] =>
    fs.readdirSync(dir).reduce((all: string[], f) => {
        const p = path.join(dir, f);
        if (fs.statSync(p).isDirectory()) {
            return f === "i18n" ? all : all.concat(files(p));
        }
        return /\.tsx?$/.test(f) && !/\.test\./.test(f) ? all.concat(p) : all;
    }, []);

const walk = (file: string, visit: (node: ts.Node) => boolean | void) => {
    const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    const go = (node: ts.Node) => {
        if (visit(node) !== false) {
            ts.forEachChild(node, go);
        }
    };
    go(source);
};

/** what the code itself asks to translate, and every string it holds */
const scan = () => {
    const asked: string[] = [];
    const held = new Set<string>();
    files(SRC).forEach(file =>
        walk(file, node => {
            if (ts.isStringLiteralLike(node)) {
                held.add(node.text);
            }
            if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
                const name = node.expression.text;
                // t("x"), tn(n, "one", "other"), and a toast (translated by the toast itself; the test lab stays in English)
                const arg = node.arguments[name === "tn" || name === "trn" ? 2 : 0];
                if (["t", "tr", "tn", "trn", "toast"].indexOf(name) >= 0 && arg && ts.isStringLiteralLike(arg) && !/^Lab:/.test(arg.text)) {
                    asked.push(arg.text);
                }
            }
        })
    );
    return { asked, held };
};

/** built of two words at run time (WeatherPanel: how hard it falls, and what) */
const COMPOSED = ["drizzle", "light", "moderate", "heavy", "torrential"].reduce((all: string[], level) => all.concat(level + " rain", level + " snow"), []);

const places = (s: string) => Array.from(new Set(s.match(/\{\d+\}/g) || [])).sort().join();

TRANSLATIONS.forEach(lang => {
    describe(`the ${lang} translation`, () => {
        const { dict, forms } = LANGUAGES[lang];
        const { asked, held } = scan();

        it("has every text", () => {
            expect(Array.from(new Set([...data(), ...asked, ...COMPOSED].filter(s => !(s in dict))))).toEqual([]);
        });

        it("has nothing stale (a changed or removed English text)", () => {
            const tables = new Set([...data(), ...COMPOSED]);
            expect(Object.keys(dict).filter(k => !held.has(k) && !tables.has(k))).toEqual([]);
        });

        it("keeps the places of a text, and has all the forms of a counted one", () => {
            const wrong = Object.keys(dict).filter(key => {
                const value = dict[key];
                const all = Array.isArray(value) ? value : [value];
                return (Array.isArray(value) && value.length !== forms) || all.some(v => !v || places(v) !== places(key));
            });
            expect(wrong).toEqual([]);
        });
    });
});

it("translates a text in one file of the dictionary only", () => {
    const keys = Object.values(PL_PARTS).reduce((all: string[], part) => all.concat(Object.keys(part)), []);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
});

it("counts the Polish way", () => {
    expect([0, 1, 2, 4, 5, 12, 14, 21, 22, 25, 112].map(LANGUAGES.pl.plural)).toEqual([2, 0, 1, 1, 2, 2, 2, 2, 1, 2, 2]);
});

it("speaks the chosen language, with the places filled", () => {
    setLang("pl");
    expect(t("Stage {0}", 3)).toBe("Etap 3");
    expect(tn(2, "Price: {0} coin", "Price: {0} coins", 2)).toBe("Cena: 2 monety");
    setLang("en");
    expect(t("Stage {0}", 3)).toBe("Stage 3");
    expect(tn(1, "Price: {0} coin", "Price: {0} coins", 1)).toBe("Price: 1 coin");
});

/** the development tools: they are not translated */
const DEV_ONLY = { files: ["ItemsOverlay.tsx", "FpsMeter.tsx", "ShopPreview.tsx"], parts: ["TestLab"] };
/** words that are the same in every language */
const SAME = /^(v|UV|km\/h|mm\/h|°C|PL|EN)$/;

it("has no words written past t() on the screen", () => {
    const found: string[] = [];
    files(path.join(SRC, "components"))
        .filter(f => /\.tsx$/.test(f) && DEV_ONLY.files.indexOf(path.basename(f)) < 0)
        .forEach(file =>
            walk(file, node => {
                if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && DEV_ONLY.parts.indexOf(node.name.text) >= 0) {
                    return false;
                }
                let text = "";
                if (ts.isJsxText(node)) {
                    text = node.text;
                } else if (ts.isJsxAttribute(node) && /^(title|aria-label|ariaLabel|label|caption|alt|placeholder)$/.test(node.name.getText())) {
                    const value = node.initializer;
                    text = value && ts.isStringLiteral(value) ? value.text : "";
                }
                text = text.trim();
                if (/[A-Za-z]{2,}/.test(text) && !SAME.test(text)) {
                    found.push(path.basename(file) + ": " + text);
                }
            })
        );
    expect(found).toEqual([]);
});
