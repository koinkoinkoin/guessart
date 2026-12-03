/**
 * Hand-built movement table.
 *
 * Wikidata movement values (P135) are poorly normalised: several items mean
 * the same thing, some are schools, some are not movements at all. Each
 * canonical movement lists the Wikidata items folded into it. Items absent
 * from this table are ignored (never guessed); the build script reports them.
 */
export interface Movement {
  fr: string;
  en: string;
  wikidata: string[];
}

export const MOVEMENTS = {
  byzantine: {
    fr: "Art byzantin",
    en: "Byzantine art",
    wikidata: ["Q211884", "Q1378978"],
  },
  gothic: {
    fr: "Gothique",
    en: "Gothic",
    wikidata: [
      "Q46825", "Q947129", "Q867769", "Q3773652", "Q1332178", "Q856643",
      "Q979160", "Q120143150",
    ],
  },
  "early-netherlandish": {
    fr: "Primitifs flamands",
    en: "Early Netherlandish painting",
    wikidata: ["Q443153"],
  },
  "early-renaissance": {
    fr: "Première Renaissance",
    en: "Early Renaissance",
    wikidata: ["Q1472236", "Q213523", "Q3357314", "Q2478178", "Q1407578", "Q913340"],
  },
  renaissance: {
    fr: "Renaissance",
    en: "Renaissance",
    wikidata: [
      "Q4692", "Q1404472", "Q2914470", "Q15885248", "Q430167", "Q5811586",
      "Q2272912", "Q3578035",
    ],
  },
  "high-renaissance": {
    fr: "Haute Renaissance",
    en: "High Renaissance",
    wikidata: ["Q1474884"],
  },
  "venetian-school": {
    fr: "École vénitienne",
    en: "Venetian school",
    wikidata: ["Q610687", "Q3578530"],
  },
  "northern-renaissance": {
    fr: "Renaissance nordique",
    en: "Northern Renaissance",
    wikidata: ["Q610877", "Q2455000", "Q2632089"],
  },
  mannerism: {
    fr: "Maniérisme",
    en: "Mannerism",
    wikidata: ["Q131808", "Q3818926", "Q584084"],
  },
  baroque: {
    fr: "Baroque",
    en: "Baroque",
    wikidata: [
      "Q37853", "Q808561", "Q6076361", "Q6076358", "Q3624106", "Q6092666",
      "Q62506", "Q1628039", "Q141177639", "Q530936", "Q98476163",
    ],
  },
  "flemish-baroque": {
    fr: "Baroque flamand",
    en: "Flemish Baroque",
    wikidata: ["Q1994273"],
  },
  "dutch-golden-age": {
    fr: "Siècle d'or néerlandais",
    en: "Dutch Golden Age",
    wikidata: ["Q2352880", "Q252645", "Q520750"],
  },
  classicism: {
    fr: "Classicisme",
    en: "Classicism",
    wikidata: ["Q170292", "Q6076367", "Q1434013"],
  },
  rococo: {
    fr: "Rococo",
    en: "Rococo",
    wikidata: ["Q122960", "Q5668507", "Q29184176"],
  },
  neoclassicism: {
    fr: "Néo-classicisme",
    en: "Neoclassicism",
    wikidata: ["Q14378", "Q577147", "Q16191884", "Q19953536"],
  },
  romanticism: {
    fr: "Romantisme",
    en: "Romanticism",
    wikidata: [
      "Q37068", "Q3088366", "Q2477112", "Q3441121", "Q2614483", "Q263985",
      "Q934618", "Q3501307", "Q3374359", "Q422681", "Q680559", "Q154432",
      "Q1125039",
    ],
  },
  "hudson-river-school": {
    fr: "Hudson River School",
    en: "Hudson River School",
    wikidata: ["Q943853", "Q3272569", "Q1159870"],
  },
  orientalism: {
    fr: "Orientalisme",
    en: "Orientalism",
    wikidata: ["Q42865", "Q765606"],
  },
  academic: {
    fr: "Art académique",
    en: "Academic art",
    wikidata: ["Q189458", "Q3268288", "Q189772"],
  },
  "barbizon-school": {
    fr: "École de Barbizon",
    en: "Barbizon school",
    wikidata: ["Q143357", "Q56306110"],
  },
  realism: {
    fr: "Réalisme",
    en: "Realism",
    wikidata: [
      "Q10857409", "Q2642826", "Q55996", "Q55995", "Q109260", "Q1232633",
      "Q574985",
    ],
  },
  "pre-raphaelite": {
    fr: "Préraphaélisme",
    en: "Pre-Raphaelite Brotherhood",
    wikidata: ["Q184814"],
  },
  aestheticism: {
    fr: "Esthétisme",
    en: "Aestheticism",
    wikidata: ["Q256922"],
  },
  impressionism: {
    fr: "Impressionnisme",
    en: "Impressionism",
    wikidata: ["Q40415", "Q2477787", "Q478717", "Q3032335", "Q125731576", "Q726483"],
  },
  "neo-impressionism": {
    fr: "Néo-impressionnisme",
    en: "Neo-impressionism",
    wikidata: ["Q150091", "Q200034", "Q2487023"],
  },
  "post-impressionism": {
    fr: "Postimpressionnisme",
    en: "Post-impressionism",
    wikidata: ["Q166713", "Q382056", "Q889525", "Q847847", "Q503708"],
  },
  symbolism: {
    fr: "Symbolisme",
    en: "Symbolism",
    wikidata: ["Q164800", "Q1879488", "Q1425138", "Q463283", "Q60797020"],
  },
  "art-nouveau": {
    fr: "Art nouveau",
    en: "Art Nouveau",
    wikidata: ["Q34636", "Q1294605", "Q1122677", "Q208208", "Q273495", "Q1133329"],
  },
  "art-deco": {
    fr: "Art déco",
    en: "Art Deco",
    wikidata: ["Q173782"],
  },
  "naive-art": {
    fr: "Art naïf et primitivisme",
    en: "Naïve art and primitivism",
    wikidata: ["Q281108", "Q848365"],
  },
  fauvism: {
    fr: "Fauvisme",
    en: "Fauvism",
    wikidata: ["Q166593", "Q2009002"],
  },
  expressionism: {
    fr: "Expressionnisme",
    en: "Expressionism",
    wikidata: ["Q80113", "Q1362030", "Q152778", "Q117035"],
  },
  "new-objectivity": {
    fr: "Nouvelle Objectivité",
    en: "New Objectivity",
    wikidata: ["Q160218"],
  },
  cubism: {
    fr: "Cubisme",
    en: "Cubism",
    wikidata: ["Q42934", "Q3006706", "Q3408836", "Q61444300", "Q519443", "Q1400843"],
  },
  futurism: {
    fr: "Futurisme",
    en: "Futurism",
    wikidata: ["Q131221"],
  },
  abstract: {
    fr: "Art abstrait",
    en: "Abstract art",
    wikidata: [
      "Q128115", "Q191970", "Q207445", "Q845421", "Q207103", "Q2316866",
      "Q1401605", "Q124354", "Q107081040",
    ],
  },
  dada: {
    fr: "Dada",
    en: "Dada",
    wikidata: ["Q6034"],
  },
  surrealism: {
    fr: "Surréalisme",
    en: "Surrealism",
    wikidata: ["Q39427", "Q3505455", "Q115125070", "Q753683"],
  },
  "magic-realism": {
    fr: "Réalisme magique",
    en: "Magic realism",
    wikidata: ["Q147516"],
  },
  "american-realism": {
    fr: "Réalisme américain",
    en: "American realism",
    wikidata: ["Q4745527", "Q469913", "Q15838173", "Q724976", "Q1578378"],
  },
  "social-realism": {
    fr: "Réalisme social",
    en: "Social realism",
    wikidata: ["Q837024", "Q180902", "Q858436"],
  },
  "abstract-expressionism": {
    fr: "Expressionnisme abstrait",
    en: "Abstract expressionism",
    wikidata: ["Q177725", "Q217213", "Q1164982"],
  },
  "pop-art": {
    fr: "Pop art",
    en: "Pop art",
    wikidata: ["Q134147", "Q276308", "Q935292"],
  },
  contemporary: {
    fr: "Art contemporain",
    en: "Contemporary art",
    wikidata: ["Q186030", "Q203209", "Q47783", "Q749832", "Q5165033", "Q55780244"],
  },
  rimpa: {
    fr: "École Rinpa",
    en: "Rinpa school",
    wikidata: ["Q3179819"],
  },
  kano: {
    fr: "École Kanō",
    en: "Kanō school",
    wikidata: ["Q252801", "Q11374568"],
  },
} as const satisfies Record<string, Movement>;

export type MovementId = keyof typeof MOVEMENTS;

/** Related movements ("close" on the movement axis). Symmetric. */
export const RELATED_MOVEMENTS: [MovementId, MovementId][] = [
  ["byzantine", "gothic"],
  ["gothic", "early-renaissance"],
  ["gothic", "early-netherlandish"],
  ["early-netherlandish", "northern-renaissance"],
  ["early-renaissance", "renaissance"],
  ["early-renaissance", "high-renaissance"],
  ["early-renaissance", "venetian-school"],
  ["renaissance", "high-renaissance"],
  ["renaissance", "venetian-school"],
  ["renaissance", "northern-renaissance"],
  ["renaissance", "mannerism"],
  ["high-renaissance", "venetian-school"],
  ["high-renaissance", "mannerism"],
  ["venetian-school", "mannerism"],
  ["northern-renaissance", "mannerism"],
  ["mannerism", "baroque"],
  ["baroque", "flemish-baroque"],
  ["baroque", "dutch-golden-age"],
  ["baroque", "classicism"],
  ["baroque", "rococo"],
  ["flemish-baroque", "dutch-golden-age"],
  ["classicism", "neoclassicism"],
  ["neoclassicism", "academic"],
  ["romanticism", "hudson-river-school"],
  ["romanticism", "orientalism"],
  ["romanticism", "barbizon-school"],
  ["academic", "orientalism"],
  ["barbizon-school", "realism"],
  ["barbizon-school", "impressionism"],
  ["realism", "impressionism"],
  ["realism", "american-realism"],
  ["realism", "social-realism"],
  ["american-realism", "social-realism"],
  ["pre-raphaelite", "aestheticism"],
  ["pre-raphaelite", "symbolism"],
  ["aestheticism", "symbolism"],
  ["impressionism", "neo-impressionism"],
  ["impressionism", "post-impressionism"],
  ["neo-impressionism", "post-impressionism"],
  ["neo-impressionism", "fauvism"],
  ["post-impressionism", "symbolism"],
  ["post-impressionism", "fauvism"],
  ["post-impressionism", "expressionism"],
  ["post-impressionism", "cubism"],
  ["post-impressionism", "naive-art"],
  ["symbolism", "art-nouveau"],
  ["symbolism", "expressionism"],
  ["art-nouveau", "art-deco"],
  ["fauvism", "expressionism"],
  ["expressionism", "new-objectivity"],
  ["expressionism", "abstract"],
  ["new-objectivity", "magic-realism"],
  ["cubism", "futurism"],
  ["cubism", "abstract"],
  ["abstract", "abstract-expressionism"],
  ["dada", "surrealism"],
  ["dada", "pop-art"],
  ["surrealism", "magic-realism"],
  ["pop-art", "contemporary"],
  ["rimpa", "kano"],
];
