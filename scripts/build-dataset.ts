/**
 * Stage 2 of data preparation: normalise the cached Wikidata entities with
 * the hand-built taxonomy tables and write data/paintings.json.
 *
 * No value is ever invented: an axis that cannot be mapped stays empty, and a
 * painting with an empty axis cannot be a target.
 *
 * Usage: tsx scripts/build-dataset.ts [--report] [--sample]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { extract, labelsOf, loadSitelinks, loadStore, type Candidates, type RawPainting, type Source } from "./lib/extract.ts";
import { MOVEMENTS, type MovementId } from "../src/taxonomy/movements.ts";
import { ARTIST_CITIZENSHIP_FIXES, COUNTRIES, type CountryId } from "../src/taxonomy/countries.ts";
import { GENRES, type GenreId } from "../src/taxonomy/genres.ts";
import { CONFIG } from "../src/config.ts";
import { IMAGE_OVERRIDES } from "../src/taxonomy/images.ts";
import { MUSEUM_ALIASES } from "../src/taxonomy/museums.ts";

const MIN_SITELINKS_GUESSABLE = CONFIG.data.minSitelinksGuessable;
/**
 * Public-domain screen for target candidates, fixed (not derived from today's date) so
 * the build is reproducible. Each retained image's licence is then checked on
 * Wikimedia Commons by the image stage.
 */
const PD = {
  status: "Q19652", // Wikidata "public domain" copyright status
  authorDiedBy: 1955, // 70 years post mortem, as of 2026
  createdBefore: 1931, // United States: published before 1931
  createdBeforeIfDeathUnknown: 1855,
};

type Labels = { fr?: string; en?: string };

export interface Painting {
  id: string;
  sitelinks: number;
  title: Labels;
  artists: { id: string; name: Labels }[];
  year: number | null;
  yearPrecision: "year" | "decade" | null;
  movements: MovementId[];
  movementSource: Source | null;
  countries: CountryId[];
  countrySource: Source | null;
  genres: GenreId[];
  museum: { id: string; name: Labels } | null;
  /**
   * Target candidate: every axis filled, public domain, has an image, and
   * within the per-artist cap. The image stage keeps the first
   * CONFIG.data.targetCount candidates whose Commons licence checks out.
   */
  candidate: boolean;
  /** Wikimedia Commons file name; only set for candidates. */
  image: string | null;
}

function index<K extends string>(table: Record<K, { wikidata: readonly string[] }>) {
  const map = new Map<string, K[]>();
  for (const key of Object.keys(table) as K[])
    for (const q of table[key].wikidata) map.set(q, [...(map.get(q) ?? []), key]);
  return map;
}
const movementIndex = index(MOVEMENTS);
const countryIndex = index(COUNTRIES);
const genreIndex = index(GENRES);

const unmapped = { movement: new Map<string, number>(), country: new Map<string, number>(), genre: new Map<string, number>() };

/** Map the first candidate source that yields at least one known value. */
function mapAxis<K extends string>(
  candidates: Candidates,
  idx: Map<string, K[]>,
  miss: Map<string, number>,
): { values: K[]; source: Source | null } {
  for (const { source, ids } of candidates) {
    const out = new Set<K>();
    for (const id of ids) {
      const hit = idx.get(id);
      if (hit) hit.forEach((k) => out.add(k));
      else miss.set(id, (miss.get(id) ?? 0) + 1);
    }
    if (out.size) return { values: [...out].sort(), source };
  }
  return { values: [], source: null };
}

function isPublicDomain(p: RawPainting): boolean {
  if (!p.copyrightStatusIds.includes(PD.status) || p.year === null) return false;
  if (p.artistDeathYear === null) return p.year < PD.createdBeforeIfDeathUnknown;
  return p.artistDeathYear <= PD.authorDiedBy && p.year < PD.createdBefore;
}

const store = loadStore();
const labels = (id: string): Labels => labelsOf(store[id]);
const raw = extract(store, loadSitelinks()).filter((p) => p.sitelinks >= MIN_SITELINKS_GUESSABLE);

/** Apply documented corrections to creators' citizenship. */
function fixCitizenship(p: RawPainting, ids: string[]): string[] {
  const fixed = p.artistIds.flatMap((a) => ARTIST_CITIZENSHIP_FIXES[a] ?? []);
  return fixed.length === p.artistIds.length && fixed.length ? fixed : ids;
}

/**
 * Museum: the collection (P195), else the location (P276). When several are
 * listed (former owners, sub-collections, occasional vandalism), keep the one
 * holding the most paintings of the corpus. Departments are folded.
 */
const holderCount = new Map<string, number>();
for (const p of raw)
  for (const id of new Set([...p.collectionIds, ...p.locationIds]))
    holderCount.set(id, (holderCount.get(id) ?? 0) + 1);
function resolveMuseum(p: RawPainting): string | null {
  // A bare country as location ("France") is not a museum.
  const real = (ids: string[]) => ids.filter((id) => !countryIndex.has(id));
  const pool = real(p.collectionIds).length ? real(p.collectionIds) : real(p.locationIds);
  let best: string | null = null;
  for (const id of pool)
    if (best === null || holderCount.get(id)! > holderCount.get(best)!) best = id;
  return best ? (MUSEUM_ALIASES[best] ?? best) : null;
}

const paintings: Painting[] = raw.map((p) => {
  const movement = mapAxis(p.movements, movementIndex, unmapped.movement);
  const country = mapAxis(
    p.countries.map((c) => (c.source === "artist" ? { ...c, ids: fixCitizenship(p, c.ids) } : c)),
    countryIndex,
    unmapped.country,
  );
  const genre = mapAxis([{ source: "painting", ids: p.genreIds }], genreIndex, unmapped.genre);
  const museumId = resolveMuseum(p);
  return {
    id: p.id,
    sitelinks: p.sitelinks,
    title: p.title,
    artists: p.artistIds.map((id) => ({ id, name: labels(id) })),
    year: p.year,
    yearPrecision: p.yearPrecision,
    movements: movement.values,
    movementSource: movement.source,
    countries: country.values,
    countrySource: country.source,
    genres: genre.values,
    museum: museumId ? { id: museumId, name: labels(museumId) } : null,
    candidate: false,
    image: null,
  };
});

const AXES: Record<string, (p: Painting) => boolean> = {
  artist: (p) => p.artists.length > 0 && p.artists.every((a) => a.name.fr && a.name.en),
  period: (p) => p.year !== null,
  region: (p) => p.countries.length > 0,
  movement: (p) => p.movements.length > 0,
  genre: (p) => p.genres.length > 0,
};
const complete = (p: Painting) =>
  Object.values(AXES).every((has) => has(p)) &&
  Boolean(p.title.fr && p.title.en && p.museum?.name.fr && p.museum?.name.en);

const rawById = new Map(raw.map((p) => [p.id, p]));
const eligible = paintings.filter((p) => {
  const r = rawById.get(p.id)!;
  return complete(p) && r.image !== null && isPublicDomain(r);
});
// Most linked first; skip a work once one of its artists has reached the cap.
const perArtist = new Map<string, number>();
for (const p of eligible) {
  const ids = p.artists.map((a) => a.id);
  if (ids.some((id) => (perArtist.get(id) ?? 0) >= CONFIG.data.maxTargetsPerArtist)) continue;
  for (const id of ids) perArtist.set(id, (perArtist.get(id) ?? 0) + 1);
  p.candidate = true;
  p.image = IMAGE_OVERRIDES[p.id] ?? rawById.get(p.id)!.image;
}

mkdirSync("data", { recursive: true });
writeFileSync(path.join("data", "paintings.json"), JSON.stringify(paintings, null, 1) + "\n");

// ---------------------------------------------------------------- reporting
const targets = paintings.filter((p) => p.candidate).slice(0, CONFIG.data.targetCount);
const pct = (n: number, d: number) => `${((100 * n) / d).toFixed(1)}%`;
console.log(`guessable: ${paintings.length} (>= ${MIN_SITELINKS_GUESSABLE} sitelinks)`);
console.log(`target-eligible: ${eligible.length}; candidates after artist cap: ${paintings.filter((p) => p.candidate).length}; first ${targets.length}` +
  (targets.length ? ` (sitelinks ${targets.at(-1)!.sitelinks}..${targets[0].sitelinks})` : ""));

if (process.argv.includes("--report")) {
  console.log("\nAxis coverage over the guessable corpus:");
  for (const [axis, has] of Object.entries(AXES)) {
    const n = paintings.filter(has).length;
    console.log(`  ${axis.padEnd(9)} ${String(n).padStart(5)}  ${pct(n, paintings.length)}${n / paintings.length < 0.8 ? "  << below 80%" : ""}`);
  }
  const all = paintings.filter((p) => Object.values(AXES).every((has) => has(p))).length;
  console.log(`  all five  ${String(all).padStart(5)}  ${pct(all, paintings.length)}`);
  const other: [string, number][] = [
    ["title fr", paintings.filter((p) => p.title.fr).length],
    ["title en", paintings.filter((p) => p.title.en).length],
    ["museum", paintings.filter((p) => p.museum).length],
    ["movement from painting", paintings.filter((p) => p.movementSource === "painting").length],
    ["movement from artist", paintings.filter((p) => p.movementSource === "artist").length],
    ["country from painting", paintings.filter((p) => p.countrySource === "painting").length],
    ["country from citizenship", paintings.filter((p) => p.countrySource === "artist").length],
    ["country from birthplace", paintings.filter((p) => p.countrySource === "birthplace").length],
    ["year at decade precision", paintings.filter((p) => p.yearPrecision === "decade").length],
  ];
  console.log("\nOther fields:");
  for (const [k, n] of other) console.log(`  ${k.padEnd(25)} ${String(n).padStart(5)}  ${pct(n, paintings.length)}`);
  for (const [axis, miss] of Object.entries(unmapped)) {
    const top = [...miss].sort((a, b) => b[1] - a[1]);
    console.log(`\nUnmapped ${axis} values: ${top.length} (${top.reduce((a, [, n]) => a + n, 0)} uses). Top:`);
    console.log("  " + top.slice(0, 12).map(([id, n]) => `${labels(id).en ?? id} ×${n}`).join(", "));
  }
}

if (process.argv.includes("--sample")) {
  // Deterministic sample: 20 targets evenly spread over the notoriety ranking.
  const step = Math.max(1, Math.floor(targets.length / 20));
  const sample = targets.filter((_, i) => i % step === 0).slice(0, 20);
  console.log("\n| Titre | Artiste | Année | Pays | Courant | Genre | Musée | Liens |");
  console.log("|---|---|---|---|---|---|---|---|");
  for (const p of sample) {
    const src = (s: Source | null) => (s === "artist" ? "*" : s === "birthplace" ? "**" : "");
    console.log(
      `| ${p.title.fr} | ${p.artists.map((a) => a.name.fr).join(", ")} | ${p.year}${p.yearPrecision === "decade" ? "~" : ""} | ` +
        `${p.countries.map((c) => COUNTRIES[c].fr).join(", ")}${src(p.countrySource)} | ` +
        `${p.movements.map((m) => MOVEMENTS[m].fr).join(", ")}${src(p.movementSource)} | ` +
        `${p.genres.map((g) => GENRES[g].fr).join(", ")} | ${p.museum?.name.fr} | ${p.sitelinks} |`,
    );
  }
}
