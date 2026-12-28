// THE LIST OF LANGUAGES. A new one: add its code to Lang and its definition here.
import { LanguageDef } from "../types";
import { en } from "./en";
import { pl } from "./pl";

export type Lang = "pl" | "en";
/** in the order of the switch */
export const LANGUAGES: Record<Lang, LanguageDef> = { pl, en };
export const SOURCE_LANG: Lang = "en";
export const LANGS = Object.keys(LANGUAGES) as Lang[];
