/**
 * Hand-built country and cultural-area tables.
 *
 * Wikidata gives historical states (Republic of Venice, Dutch Republic...).
 * Each is folded into the present-day country that holds its core territory.
 * States straddling several countries map to all of them. Items absent from
 * this table are ignored (never guessed); the build script reports them.
 * The Holy Roman Empire is deliberately absent: it spans too many countries
 * and Wikidata uses it loosely (e.g. as Raphael's only citizenship).
 */
export interface Country {
  fr: string;
  en: string;
  wikidata: string[];
}

export const COUNTRIES = {
  FR: {
    fr: "France",
    en: "France",
    wikidata: ["Q142", "Q70972", "Q69323", "Q70802", "Q71084", "Q155019", "Q4712"],
  },
  IT: {
    fr: "Italie",
    en: "Italy",
    wikidata: [
      "Q38", "Q4948", "Q148540", "Q170174", "Q153529", "Q172579", "Q3960415",
      "Q188586", "Q173065", "Q1365493", "Q649202", "Q25934646", "Q154849",
      "Q736727", "Q2252973", "Q693570", "Q174306", "Q2044", "Q1891", "Q220",
    ],
  },
  ES: {
    fr: "Espagne",
    en: "Spain",
    wikidata: ["Q29", "Q217196", "Q204920", "Q142417", "Q15581", "Q80702", "Q179293"],
  },
  PT: { fr: "Portugal", en: "Portugal", wikidata: ["Q45", "Q45670"] },
  NL: {
    fr: "Pays-Bas",
    en: "Netherlands",
    wikidata: [
      "Q55", "Q29999", "Q170072", "Q27996474", "Q15864",
      // Straddling present-day Belgium and the Netherlands:
      "Q1031430", "Q157109", "Q476033", "Q159856",
    ],
  },
  BE: {
    fr: "Belgique",
    en: "Belgium",
    wikidata: [
      "Q31", "Q622783", "Q6581823",
      "Q1031430", "Q157109", "Q476033", "Q159856",
    ],
  },
  LU: { fr: "Luxembourg", en: "Luxembourg", wikidata: ["Q32"] },
  GB: {
    fr: "Royaume-Uni",
    en: "United Kingdom",
    wikidata: ["Q145", "Q174193", "Q161885", "Q179876", "Q21", "Q22", "Q84"],
  },
  IE: { fr: "Irlande", en: "Ireland", wikidata: ["Q27", "Q31747"] },
  DE: {
    fr: "Allemagne",
    en: "Germany",
    wikidata: [
      "Q183", "Q27306", "Q47261", "Q154195", "Q153015", "Q43287",
      "Q1206012", "Q7318", "Q186320", "Q529605", "Q168651", "Q2843",
      "Q704288", "Q159631", "Q158445", "Q682318",
    ],
  },
  AT: {
    fr: "Autriche",
    en: "Austria",
    wikidata: ["Q40", "Q533534", "Q131964", "Q28513"],
  },
  CH: {
    fr: "Suisse",
    en: "Switzerland",
    wikidata: ["Q39", "Q672685", "Q23366230", "Q319586"],
  },
  DK: { fr: "Danemark", en: "Denmark", wikidata: ["Q35", "Q756617"] },
  SE: { fr: "Suède", en: "Sweden", wikidata: ["Q34"] },
  NO: { fr: "Norvège", en: "Norway", wikidata: ["Q20"] },
  FI: { fr: "Finlande", en: "Finland", wikidata: ["Q33", "Q62633"] },
  IS: { fr: "Islande", en: "Iceland", wikidata: ["Q189"] },
  RU: {
    fr: "Russie",
    en: "Russia",
    wikidata: ["Q159", "Q34266", "Q15180", "Q2184", "Q2305208", "Q139319"],
  },
  PL: {
    fr: "Pologne",
    en: "Poland",
    wikidata: ["Q36", "Q501303", "Q207272", "Q221457"],
  },
  CZ: {
    fr: "Tchéquie",
    en: "Czechia",
    wikidata: ["Q33946", "Q140359", "Q2010024"],
  },
  SK: { fr: "Slovaquie", en: "Slovakia", wikidata: ["Q214"] },
  HU: { fr: "Hongrie", en: "Hungary", wikidata: ["Q28"] },
  LV: { fr: "Lettonie", en: "Latvia", wikidata: ["Q211"] },
  EE: { fr: "Estonie", en: "Estonia", wikidata: ["Q191"] },
  LT: { fr: "Lituanie", en: "Lithuania", wikidata: ["Q37"] },
  RO: { fr: "Roumanie", en: "Romania", wikidata: ["Q218"] },
  RS: { fr: "Serbie", en: "Serbia", wikidata: ["Q403"] },
  AL: { fr: "Albanie", en: "Albania", wikidata: ["Q222"] },
  GR: { fr: "Grèce", en: "Greece", wikidata: ["Q41", "Q844930"] },
  US: { fr: "États-Unis", en: "United States", wikidata: ["Q30"] },
  CA: { fr: "Canada", en: "Canada", wikidata: ["Q16"] },
  MX: { fr: "Mexique", en: "Mexico", wikidata: ["Q96"] },
  BR: { fr: "Brésil", en: "Brazil", wikidata: ["Q155"] },
  CL: { fr: "Chili", en: "Chile", wikidata: ["Q298"] },
  JP: { fr: "Japon", en: "Japan", wikidata: ["Q17"] },
  CN: {
    fr: "Chine",
    en: "China",
    wikidata: [
      "Q29520", "Q8733", "Q7313", "Q1147043", "Q7462", "Q9683", "Q319460",
      "Q1326742", "Q306928", "Q3916378",
    ],
  },
  KR: { fr: "Corée", en: "Korea", wikidata: ["Q18097", "Q28179"] },
  IN: { fr: "Inde", en: "India", wikidata: ["Q33296", "Q129286", "Q150058"] },
  PH: { fr: "Philippines", en: "Philippines", wikidata: ["Q928"] },
  ID: { fr: "Indonésie", en: "Indonesia", wikidata: ["Q188161"] },
  TR: { fr: "Turquie", en: "Turkey", wikidata: ["Q43", "Q12560"] },
  IR: { fr: "Iran", en: "Iran", wikidata: ["Q18234383"] },
  AZ: { fr: "Azerbaïdjan", en: "Azerbaijan", wikidata: ["Q227"] },
  EG: { fr: "Égypte", en: "Egypt", wikidata: ["Q11768", "Q202311"] },
  SD: { fr: "Soudan", en: "Sudan", wikidata: ["Q1049"] },
  AU: { fr: "Australie", en: "Australia", wikidata: ["Q408"] },
} as const satisfies Record<string, Country>;

export type CountryId = keyof typeof COUNTRIES;

export interface Area {
  fr: string;
  en: string;
  countries: CountryId[];
}

/**
 * Cultural areas. A country may belong to several; two countries are "close"
 * when they share at least one area.
 */
export const AREAS = {
  "western-europe": {
    fr: "Europe de l'Ouest",
    en: "Western Europe",
    countries: ["FR", "BE", "NL", "LU", "GB", "IE", "DE", "AT", "CH"],
  },
  "mediterranean-europe": {
    fr: "Europe méditerranéenne",
    en: "Mediterranean Europe",
    countries: ["FR", "IT", "ES", "PT", "GR"],
  },
  "nordic-europe": {
    fr: "Europe du Nord",
    en: "Nordic Europe",
    countries: ["DK", "SE", "NO", "FI", "IS"],
  },
  "central-eastern-europe": {
    fr: "Europe centrale et orientale",
    en: "Central and Eastern Europe",
    countries: ["RU", "PL", "CZ", "SK", "HU", "AT", "LV", "EE", "LT", "RO", "RS", "AL"],
  },
  "north-america": {
    fr: "Amérique du Nord",
    en: "North America",
    countries: ["US", "CA"],
  },
  "latin-america": {
    fr: "Amérique latine",
    en: "Latin America",
    countries: ["MX", "BR", "CL"],
  },
  "east-asia": {
    fr: "Asie de l'Est",
    en: "East Asia",
    countries: ["JP", "CN", "KR"],
  },
  "south-southeast-asia": {
    fr: "Asie du Sud et du Sud-Est",
    en: "South and Southeast Asia",
    countries: ["IN", "PH", "ID"],
  },
  "middle-east-north-africa": {
    fr: "Moyen-Orient et Afrique du Nord",
    en: "Middle East and North Africa",
    countries: ["TR", "IR", "AZ", "EG", "SD"],
  },
  oceania: {
    fr: "Océanie",
    en: "Oceania",
    countries: ["AU"],
  },
} as const satisfies Record<string, Area>;

export type AreaId = keyof typeof AREAS;

/**
 * Corrections for creators whose citizenship is wrong on Wikidata. Each entry
 * replaces the creator's citizenship (P27) with the given Wikidata country.
 * Keep this list short and justified.
 */
export const ARTIST_CITIZENSHIP_FIXES: Record<string, string> = {
  // John William Waterhouse: English painter born in Rome; Wikidata only
  // lists "Kingdom of Italy".
  Q212754: "Q145",
};
