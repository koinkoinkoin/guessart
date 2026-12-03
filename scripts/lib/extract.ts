/**
 * Turn cached raw Wikidata entities into flat painting records.
 * Purely structural: no normalisation, no guessing. Each axis records where
 * its value comes from (the painting itself or its creator).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { RawEntity, Value } from "../fetch-wikidata.ts";

const CACHE = path.join("data", ".cache");

export type Source = "painting" | "artist" | "birthplace";

/** Candidate raw values for an axis, most specific source first. */
export type Candidates = { source: Source; ids: string[] }[];

export interface RawPainting {
  id: string;
  sitelinks: number;
  title: { fr?: string; en?: string };
  artistIds: string[];
  /** Year of inception; null when unknown or vaguer than a decade. */
  year: number | null;
  yearPrecision: "year" | "decade" | null;
  /** Movement of the painting, else of its creators. */
  movements: Candidates;
  /** Country of origin of the painting, else citizenship of its creators,
   *  else country of their birthplaces. */
  countries: Candidates;
  genreIds: string[];
  /** Collection (P195) items. */
  collectionIds: string[];
  /** Location (P276) items. */
  locationIds: string[];
  image: string | null;
  copyrightStatusIds: string[];
  /** Latest death year among creators, when known for all of them. */
  artistDeathYear: number | null;
}

export type Store = Record<string, RawEntity>;

const itemIds = (values: Value[] | undefined): string[] =>
  (values ?? []).flatMap((v) => ("id" in v ? [v.id] : []));

/** Wikidata time strings look like "+1889-06-00T00:00:00Z" (or "-0500-..."). */
function yearOf(v: Value): { year: number; precision: number } | null {
  if (!("time" in v)) return null;
  const m = /^([+-]\d+)-/.exec(v.time);
  return m ? { year: Number(m[1]), precision: v.precision } : null;
}

/** French and English labels, falling back on Wikidata's default label. */
export function labelsOf(e: RawEntity | undefined): { fr?: string; en?: string } {
  const l = e?.labels ?? {};
  return { fr: l.fr ?? l.mul, en: l.en ?? l.mul };
}

export function loadStore(): Store {
  return JSON.parse(readFileSync(path.join(CACHE, "entities.json"), "utf8"));
}

/** Sitelink count per work, from the cached SPARQL results. */
export function loadSitelinks(): Map<string, number> {
  const dir = path.join(CACHE, "sitelinks");
  const result = new Map<string, number>();
  if (!existsSync(dir)) return result;
  for (const file of readdirSync(dir)) {
    // "<n>.csv" lists works with exactly n sitelinks; "extra.csv" has a count column.
    const n = Number(path.basename(file, ".csv"));
    for (const line of readFileSync(path.join(dir, file), "utf8").split(/\r?\n/).slice(1)) {
      const [uri, count] = line.trim().split(",");
      const id = uri.split("/").pop();
      if (id && /^Q\d+$/.test(id)) result.set(id, Number.isNaN(n) ? Number(count) : n);
    }
  }
  return result;
}

export function extract(store: Store, sitelinks: Map<string, number>): RawPainting[] {
  const out: RawPainting[] = [];
  for (const [id, links] of sitelinks) {
    const e = store[id];
    if (!e) continue;
    const c = e.claims;
    const artistIds = itemIds(c.P170);
    const artists = artistIds.map((a) => store[a]).filter(Boolean);

    // Inception: keep the latest best-ranked date (completion of the work).
    let year: number | null = null;
    let yearPrecision: RawPainting["yearPrecision"] = null;
    for (const v of c.P571 ?? []) {
      const y = yearOf(v);
      if (!y || y.precision < 8) continue; // century or vaguer: unknown
      if (year === null || y.year > year) {
        // Decade precision is stored as its first year: use the middle.
        year = y.precision === 8 ? Math.floor(y.year / 10) * 10 + 5 : y.year;
        yearPrecision = y.precision === 8 ? "decade" : "year";
      }
    }

    const fromArtists = (prop: string) => [
      ...new Set(artists.flatMap((a) => itemIds(a.claims[prop]))),
    ];
    const birthCountries = [
      ...new Set(
        artists
          .flatMap((a) => itemIds(a.claims.P19))
          .flatMap((place) => itemIds(store[place]?.claims.P17)),
      ),
    ];
    const candidates = (list: [Source, string[]][]): Candidates =>
      list.filter(([, ids]) => ids.length).map(([source, ids]) => ({ source, ids }));

    const deaths = artists.map((a) => {
      const ys = (a.claims.P570 ?? []).map(yearOf).filter(Boolean) as { year: number }[];
      return ys.length ? Math.max(...ys.map((y) => y.year)) : null;
    });
    const artistDeathYear =
      deaths.length && deaths.every((d) => d !== null)
        ? Math.max(...(deaths as number[]))
        : null;

    const image = (c.P18 ?? []).find((v) => "text" in v) as { text: string } | undefined;
    out.push({
      id,
      sitelinks: links,
      title: labelsOf(e),
      artistIds,
      year,
      yearPrecision,
      movements: candidates([
        ["painting", itemIds(c.P135)],
        ["artist", fromArtists("P135")],
      ]),
      countries: candidates([
        ["painting", itemIds(c.P495)],
        ["artist", fromArtists("P27")],
        ["birthplace", birthCountries],
      ]),
      genreIds: itemIds(c.P136),
      collectionIds: itemIds(c.P195),
      locationIds: itemIds(c.P276),
      image: image?.text ?? null,
      copyrightStatusIds: itemIds(c.P6216),
      artistDeathYear,
    });
  }
  return out.sort((a, b) => b.sitelinks - a.sitelinks || a.id.localeCompare(b.id));
}
