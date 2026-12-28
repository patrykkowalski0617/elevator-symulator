import { LanguageDef } from "../types";
import { PL } from "../pl";

export const pl: LanguageDef = {
    name: "Polski",
    dict: PL,
    forms: 3,
    // 1 moneta, 2 monety, 5 monet, 12 monet, 22 monety
    plural: n => (n === 1 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2),
    forPointer: (text, pointer) =>
        pointer === "touch"
            ? text
                  .replace(/Kliknij prawym przyciskiem/g, "Przytrzymaj")
                  .replace(/kliknij prawym przyciskiem/g, "przytrzymaj")
                  .replace(/Kliknij/g, "Stuknij")
                  .replace(/kliknij/g, "stuknij")
                  .replace(/klikniesz/g, "stukniesz")
                  .replace(/Kliknięcie/g, "Stuknięcie")
                  .replace(/🖱/g, "👆")
            : pointer === "hybrid"
            ? text.replace(/(Kliknij|kliknij) prawym przyciskiem/g, "$1 prawym przyciskiem (albo przytrzymaj)")
            : text
};
