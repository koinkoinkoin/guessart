/**
 * Hand-built genre table: Wikidata genre values (P136) folded into a short
 * list. Items absent from this table (movements used as genres, techniques,
 * overly generic values) are ignored; the build script reports them.
 */
export interface Genre {
  fr: string;
  en: string;
  wikidata: string[];
}

export const GENRES = {
  religious: {
    fr: "Scène religieuse",
    en: "Religious scene",
    wikidata: ["Q2864737", "Q3374349", "Q4984265", "Q20111294"],
  },
  mythological: {
    fr: "Scène mythologique",
    en: "Mythological scene",
    wikidata: ["Q3374376", "Q53017426", "Q122173"],
  },
  history: {
    fr: "Peinture d'histoire",
    en: "History painting",
    wikidata: ["Q742333", "Q3374353", "Q131199326"],
  },
  allegory: {
    fr: "Allégorie",
    en: "Allegory",
    wikidata: ["Q2839016"],
  },
  portrait: {
    fr: "Portrait",
    en: "Portrait",
    wikidata: [
      "Q134307", "Q192110", "Q1551015", "Q19547247", "Q19968941", "Q3399515",
      "Q30303254", "Q1433099", "Q2415378", "Q24205322", "Q60133444",
      "Q2348713", "Q15146165", "Q939654", "Q4382010",
    ],
  },
  "genre-scene": {
    fr: "Scène de genre",
    en: "Genre scene",
    wikidata: [
      "Q1047337", "Q18811686", "Q15023124", "Q1185399", "Q390001", "Q742530",
      "Q61686009", "Q12012994",
    ],
  },
  nude: {
    fr: "Nu",
    en: "Nude",
    wikidata: ["Q40446", "Q1168168", "Q3064465"],
  },
  landscape: {
    fr: "Paysage",
    en: "Landscape",
    wikidata: [
      "Q191163", "Q158607", "Q1935974", "Q166030", "Q141399995", "Q7046534",
      "Q18353841", "Q18822288", "Q2278308", "Q138006427", "Q21074330",
    ],
  },
  "still-life": {
    fr: "Nature morte",
    en: "Still life",
    wikidata: ["Q170571", "Q12303833", "Q733095", "Q2457203", "Q56199405"],
  },
  animal: {
    fr: "Peinture animalière",
    en: "Animal painting",
    wikidata: ["Q16875712", "Q7523427"],
  },
  abstract: {
    fr: "Abstraction",
    en: "Abstract",
    wikidata: ["Q128115", "Q217213", "Q846561"],
  },
} as const satisfies Record<string, Genre>;

export type GenreId = keyof typeof GENRES;
