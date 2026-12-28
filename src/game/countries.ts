// Where the seasons of the sky come from when the player picks a country. The season is NOT a property of a continent: it depends on the
// hemisphere and on the climate (Africa, Asia and America lie on both sides of the equator; near the equator there is no summer and winter, only
// a wet and a dry season). So every country carries its own small climate: the hemisphere, the kind, and for the tropics the wet months.

export type ClimateKind =
    | "temperate" // four seasons (spring, summer, autumn, winter); in the south the same, half a year later
    | "cold" // four seasons, but the winter is long (November to March) and the summer short (northern countries only)
    | "tropical" // two seasons: wet and dry (the wet one is the window `wet`, in months 0..11, it may wrap round the new year)
    | "arid"; // desert: dry all the year

export interface Country {
    name: string;
    kind: ClimateKind;
    /** the hemisphere of the country (the south has the seasons the other way round) */
    hemi: "N" | "S";
    /** for the tropics: the first and the last month (0 = January) of the wet season */
    wet?: [number, number];
    /** one line when a country has more than one climate: which one the game follows */
    note?: string;
}

const T = (name: string, hemi: "N" | "S" = "N", note?: string): Country => ({ name, kind: "temperate", hemi, note });
const C = (name: string, note?: string): Country => ({ name, kind: "cold", hemi: "N", note });
const W = (name: string, wet: [number, number], hemi: "N" | "S" = "N", note?: string): Country => ({ name, kind: "tropical", hemi, wet, note });
const A = (name: string, hemi: "N" | "S" = "N", note?: string): Country => ({ name, kind: "arid", hemi, note });

export const CONTINENTS: { name: string; countries: Country[] }[] = [
    {
        name: "Europe",
        countries: [
            T("Czechia"),
            T("France"),
            T("Germany"),
            T("Greece"),
            C("Finland"),
            C("Iceland"),
            T("Italy"),
            T("Netherlands"),
            C("Norway"),
            T("Poland"),
            T("Portugal"),
            C("Russia", "Moscow and the north: a long winter"),
            T("Spain"),
            C("Sweden"),
            T("Turkey", "N", "Ankara and the coasts: four seasons"),
            T("Ukraine"),
            T("United Kingdom")
        ]
    },
    {
        name: "Asia",
        countries: [
            T("China", "N", "Beijing and Shanghai: four seasons (the south is tropical)"),
            W("India", [5, 8], "N", "The monsoon: rain from June to September"),
            W("Indonesia", [10, 3]),
            T("Israel"),
            T("Japan"),
            C("Kazakhstan"),
            W("Malaysia", [0, 11], "N", "Wet all year round, with dry spells"),
            C("Mongolia"),
            W("Nepal", [5, 8]),
            W("Philippines", [5, 10]),
            A("Saudi Arabia"),
            W("Singapore", [0, 11], "N", "Wet all year round, with dry spells"),
            T("South Korea"),
            W("Thailand", [4, 9]),
            A("United Arab Emirates"),
            W("Vietnam", [4, 9])
        ]
    },
    {
        name: "Africa",
        countries: [
            A("Algeria"),
            A("Egypt"),
            W("Ethiopia", [5, 8]),
            W("Ghana", [3, 9]),
            W("Kenya", [2, 5], "S", "The long rains: March to June (it lies on the equator)"),
            A("Libya"),
            W("Madagascar", [10, 3], "S"),
            T("Morocco"),
            W("Nigeria", [3, 9]),
            W("Senegal", [6, 9]),
            T("South Africa", "S", "Cape Town and Johannesburg: four seasons, the south way round"),
            W("Tanzania", [2, 4], "S")
        ]
    },
    {
        name: "North America",
        countries: [
            C("Canada"),
            W("Costa Rica", [4, 10]),
            W("Cuba", [4, 9]),
            W("Guatemala", [4, 9]),
            W("Jamaica", [4, 10]),
            W("Mexico", [5, 9], "N", "Mexico City and the south: rain from June to October"),
            W("Panama", [4, 10]),
            T("United States", "N", "The mainland: four seasons")
        ]
    },
    {
        name: "South America",
        countries: [
            T("Argentina", "S"),
            W("Bolivia", [10, 3], "S"),
            W("Brazil", [9, 2], "S", "Rio and São Paulo: the rain from October to March"),
            T("Chile", "S"),
            W("Colombia", [0, 11], "N", "Wet all year round, with dry spells"),
            W("Ecuador", [0, 4], "S"),
            W("Peru", [11, 3], "S", "Lima is gray all year; the game follows the highlands, where it rains from December to April"),
            T("Uruguay", "S"),
            W("Venezuela", [4, 10])
        ]
    },
    {
        name: "Oceania",
        countries: [
            T("Australia", "S", "Sydney and Melbourne: four seasons, the south way round (the north is tropical)"),
            W("Fiji", [10, 3], "S"),
            T("New Zealand", "S"),
            W("Papua New Guinea", [11, 4], "S"),
            W("Samoa", [10, 3], "S")
        ]
    }
];

export const ALL_COUNTRIES: Country[] = CONTINENTS.reduce((all, c) => all.concat(c.countries), [] as Country[]);

export const findCountry = (name: string): Country | undefined => ALL_COUNTRIES.find(c => c.name === name);

export const continentOf = (name: string): string => (CONTINENTS.find(c => c.countries.some(x => x.name === name)) || CONTINENTS[0]).name;

// Where the player is, without a guess from the browser's settings. Each country of the list has a point in its middle (lat, lon), its area in
// thousands of km2 and its official languages. "Find my country" asks the browser for the place (it asks the player for permission); without
// the permission the game takes the language of the browser and the biggest country of that language.
// [name, lat, lon, area (thousand km2), official languages]
const LOCAL: Array<[string, number, number, number, string]> = [
    ["Czechia", 49.8, 15.5, 79, "cs"], ["France", 46.6, 2.4, 552, "fr"], ["Germany", 51.2, 10.4, 357, "de"], ["Greece", 39.1, 21.8, 132, "el"],
    ["Finland", 64.5, 26.0, 338, "fi sv"], ["Iceland", 64.9, -19.0, 103, "is"], ["Italy", 42.8, 12.8, 301, "it"], ["Netherlands", 52.2, 5.3, 42, "nl"],
    ["Norway", 61.0, 8.5, 385, "no nb nn"], ["Poland", 52.1, 19.4, 313, "pl"], ["Portugal", 39.6, -8.0, 92, "pt"], ["Russia", 61.5, 105.0, 17098, "ru"],
    ["Spain", 40.2, -3.7, 506, "es"], ["Sweden", 62.0, 15.0, 450, "sv"], ["Turkey", 39.0, 35.2, 784, "tr"], ["Ukraine", 49.0, 31.5, 604, "uk"],
    ["United Kingdom", 54.0, -2.5, 243, "en"], ["China", 35.9, 104.2, 9597, "zh"], ["India", 22.6, 79.0, 3287, "hi en"], ["Indonesia", -2.5, 118.0, 1905, "id"],
    ["Israel", 31.0, 34.9, 22, "he ar"], ["Japan", 36.2, 138.3, 378, "ja"], ["Kazakhstan", 48.0, 67.0, 2725, "kk ru"], ["Malaysia", 4.2, 102.0, 330, "ms en"],
    ["Mongolia", 46.9, 103.8, 1564, "mn"], ["Nepal", 28.4, 84.1, 148, "ne"], ["Philippines", 12.9, 121.8, 300, "tl en"], ["Saudi Arabia", 23.9, 45.1, 2150, "ar"],
    ["Singapore", 1.35, 103.8, 1, "en ms zh ta"], ["South Korea", 36.5, 127.9, 100, "ko"], ["Thailand", 15.9, 101.0, 513, "th"],
    ["United Arab Emirates", 23.4, 53.8, 84, "ar"], ["Vietnam", 14.1, 108.3, 331, "vi"], ["Algeria", 28.0, 2.6, 2382, "ar"], ["Egypt", 26.8, 30.8, 1002, "ar"],
    ["Ethiopia", 9.1, 40.5, 1104, "am"], ["Ghana", 7.9, -1.0, 239, "en"], ["Kenya", 0.0, 37.9, 580, "sw en"], ["Libya", 26.3, 17.2, 1760, "ar"],
    ["Madagascar", -18.8, 46.9, 587, "mg fr"], ["Morocco", 31.8, -7.1, 447, "ar"], ["Nigeria", 9.1, 8.7, 924, "en"], ["Senegal", 14.5, -14.5, 197, "fr"],
    ["South Africa", -30.6, 22.9, 1221, "en"], ["Tanzania", -6.4, 34.9, 945, "sw en"], ["Canada", 56.1, -106.3, 9985, "en fr"], ["Costa Rica", 9.7, -83.8, 51, "es"],
    ["Cuba", 21.5, -79.5, 110, "es"], ["Guatemala", 15.8, -90.2, 109, "es"], ["Jamaica", 18.1, -77.3, 11, "en"], ["Mexico", 23.6, -102.5, 1964, "es"],
    ["Panama", 8.5, -80.8, 75, "es"], ["United States", 39.8, -98.6, 9834, "en"], ["Argentina", -38.4, -63.6, 2780, "es"], ["Bolivia", -16.3, -63.6, 1099, "es qu ay"],
    ["Brazil", -14.2, -51.9, 8516, "pt"], ["Chile", -35.7, -71.5, 756, "es"], ["Colombia", 4.6, -74.3, 1142, "es"], ["Ecuador", -1.8, -78.2, 257, "es qu"],
    ["Peru", -9.2, -75.0, 1285, "es qu"], ["Uruguay", -32.5, -55.8, 176, "es"], ["Venezuela", 6.4, -66.6, 916, "es"], ["Australia", -25.3, 133.8, 7692, "en"],
    ["Fiji", -17.7, 178.1, 18, "en fj hi"], ["New Zealand", -40.9, 174.9, 268, "en mi"], ["Papua New Guinea", -6.3, 143.9, 463, "en ho tpi"], ["Samoa", -13.8, -172.1, 3, "sm en"]
];

/** the languages of the browser, the first one first (the first one with a country of the list decides) */
export const browserLanguages = (): string[] => {
    const nav = typeof navigator !== "undefined" ? navigator : undefined;
    const langs = nav ? (nav.languages && nav.languages.length ? [...nav.languages] : [nav.language || ""]) : [];
    return langs.map(l => l.split("-")[0].toLowerCase()).filter(Boolean);
};

/** the biggest country of the list where one of the languages is official (without a place: a guess from the language) */
export const countryOfLanguage = (langs: string[]): string => {
    for (const lang of langs) {
        const found = LOCAL.filter(c => c[4].split(" ").includes(lang)).sort((a, b) => b[3] - a[3]);
        if (found.length) {
            return found[0][0];
        }
    }
    return "Poland";
};

/** the country of the list whose middle is the nearest to the place (rough: it can be wrong near a border) */
export const nearestCountry = (lat: number, lon: number): string => {
    const cos = Math.cos((lat * Math.PI) / 180);
    let best = LOCAL[0];
    let bestD = Infinity;
    for (const c of LOCAL) {
        const dLat = c[1] - lat;
        const dLon = (((c[2] - lon + 540) % 360) - 180) * cos;
        const d = dLat * dLat + dLon * dLon;
        if (d < bestD) {
            bestD = d;
            best = c;
        }
    }
    return best[0];
};
