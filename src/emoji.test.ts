import fs from "fs";
import path from "path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EMOJI, emojiFile } from "./emoji";
import { EMOJI_DATA } from "./emojiData";

// Every emoji written anywhere in the source must be in the list and have its file, otherwise it shows in the font of the device again.
const KEEP = "★☆♪♫▲▼✓✕↻☐☑✦▶"; // text symbols, not emoji
const EMO = "[\\u{1F000}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{2B00}-\\u{2BFF}\\u{2300}-\\u{23FF}]";
const SEQ = new RegExp(EMO + "\\uFE0F?(?:\\u200D" + EMO + "\\uFE0F?)*", "gu");

const files = (dir: string): string[] =>
    fs.readdirSync(dir).reduce((all: string[], f) => {
        const p = path.join(dir, f);
        if (fs.statSync(p).isDirectory()) return all.concat(files(p));
        return /\.tsx?$/.test(f) && !/\.test\.ts$/.test(f) && f !== "emoji.tsx" ? all.concat(p) : all;
    }, []);

describe("emoji", () => {
    it("every emoji of the source is in the list and has a file", () => {
        const listed = EMOJI.map(e => e.replace(/️/g, ""));
        const missing: string[] = [];
        files(path.join(__dirname)).forEach(f => {
            (fs.readFileSync(f, "utf8").replace(/\\u200d/gi, "\u200D").match(SEQ) || []).forEach(m => {
                const k = m.replace(/️/g, "");
                if (KEEP.indexOf(k) >= 0) return;
                if (listed.indexOf(k) < 0) missing.push(path.basename(f) + " " + k + " " + emojiFile(k));
            });
        });
        expect(missing).toEqual([]);
        const noFile = EMOJI.filter(e => !fs.existsSync(path.join(__dirname, "..", "public", "emoji", emojiFile(e) + ".svg")));
        expect(noFile).toEqual([]);
        // the pictures are packed into the bundle (node tools/emoji-data.js after adding a file)
        expect(EMOJI.filter(e => !EMOJI_DATA[emojiFile(e)])).toEqual([]);
    });

    it("a text with an emoji becomes text, image, text", () => {
        const html = renderToStaticMarkup(React.createElement("p", null, "Fire 🔥 alarm! ", "😮‍💨", " ❤️"));
        expect(html).toContain('<img class="emo"');
        expect((html.match(/<img class="emo"/g) || []).length).toBe(3); // the fire, the face exhaling (one picture for two emoji) and the heart
        expect(html).toContain('alt="\u{1F62E}\u200D\u{1F4A8}"');
        expect(html.replace(/alt="[^"]*"/g, "")).not.toContain("🔥");
        expect(renderToStaticMarkup(React.createElement("p", null, "★ ♪ plain"))).toBe("<p>★ ♪ plain</p>");
        expect(renderToStaticMarkup(React.createElement("title", null, "🔥"))).toBe("<title>🔥</title>");
    });
});
