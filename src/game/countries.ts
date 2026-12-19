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
