/** the forms of a counted text, in the order of the language's `plural` (English: one, other; Polish: one, few, many) */
export type Forms = string[];
/** the English text of the code -> the text of a language */
export type Dict = { [english: string]: string | Forms };

/** how the player points: a finger, a mouse, or a computer that has both */
export type Pointer = "touch" | "mouse" | "hybrid";

export interface LanguageDef {
    /** the name of the language in that language */
    name: string;
    dict: Dict;
    /** how many forms a counted text has, and which one goes with `n` */
    forms: number;
    plural: (n: number) => number;
    /** the texts talk about clicks: on a touch screen they talk about taps and a long press */
    forPointer: (text: string, pointer: Pointer) => string;
}
