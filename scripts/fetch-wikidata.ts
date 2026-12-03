/**
 * Stage 1 of data preparation: fetch raw painting metadata from Wikidata.
 *
 * 1. List paintings (P31 = Q3305213) having at least MIN_SITELINKS sitelinks,
 *    plus series, frescoes and altarpieces (see EXTRA_CLASSES).
 *    A range filter on sitelinks times out on the public SPARQL endpoint, so we
 *    issue one indexed query per exact sitelink count.
 * 2. Fetch the entities (labels + a subset of claims) through wbgetentities.
 * 3. Fetch every entity they reference (creators, movements, countries,
 *    genres, museums) the same way.
 *
 * Everything is cached under data/.cache so the script can be re-run and
 * resumed. Nothing is inferred here: missing statements stay missing.
 *
 * Behind an HTTPS proxy, run with NODE_USE_ENV_PROXY=1.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadSitelinks } from "./lib/extract.ts";
import { request, sleep } from "./lib/http.ts";
import { MUSEUM_ALIASES } from "../src/taxonomy/museums.ts";

const SPARQL = "https://query.wikidata.org/sparql";
const API = "https://www.wikidata.org/w/api.php";

const MIN_SITELINKS = 5;
const MAX_SITELINKS = 200; // Mona Lisa, the most linked painting, has ~146.
const PAINTING = "Q3305213";
/** Painted works that Wikidata does not class as "painting". */
const EXTRA_CLASSES = [
  "Q15727816", // painting series
  "Q18573970", // group of paintings
  "Q16905563", // cycle of paintings
  "Q22669139", // fresco
  "Q134194", // fresco painting
  "Q99516640", // wall painting
  "Q16905550", // cycle of frescoes
  "Q1278452", // polyptych
  "Q79218", // triptych
  "Q11801536", // winged altarpiece
];

const CACHE = path.join("data", ".cache");
const SITELINKS_DIR = path.join(CACHE, "sitelinks");
const ENTITIES_FILE = path.join(CACHE, "entities.json");

/** Claims kept for paintings. */
const PAINTING_PROPS = [
  "P31", // instance of
  "P170", // creator
  "P571", // inception
  "P135", // movement
  "P495", // country of origin
  "P136", // genre
  "P276", // location
  "P195", // collection
  "P18", // image (Commons file name)
  "P6216", // copyright status
];
/** Claims kept for referenced entities (creators, places, museums...). */
const REF_PROPS = [
  "P31", // instance of
  "P135", // movement (creators)
  "P27", // country of citizenship (creators)
  "P19", // place of birth (creators)
  "P569", // date of birth
  "P570", // date of death
  "P17", // country (places)
];
/** Painting claims whose values must be fetched as entities. */
const FOLLOW = ["P170", "P135", "P495", "P136", "P276", "P195"];
/** Creator claims whose values must be fetched as entities. */
const FOLLOW_REF = ["P135", "P27", "P19"];

export type Value =
  | { id: string }
  | { time: string; precision: number }
  | { text: string };

export interface RawEntity {
  id: string;
  /** "mul" is Wikidata's default label, valid for every language. */
  labels: { fr?: string; en?: string; mul?: string };
  claims: Record<string, Value[]>;
  sitelinks?: number;
}

function sparqlCsv(query: string): Promise<string> {
  return request(SPARQL, {
    method: "POST",
    headers: {
      Accept: "text/csv",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ query }),
  });
}

async function listPaintings(): Promise<Map<string, number>> {
  mkdirSync(SITELINKS_DIR, { recursive: true });
  for (let n = MIN_SITELINKS; n <= MAX_SITELINKS; n++) {
    const file = path.join(SITELINKS_DIR, `${n}.csv`);
    if (!existsSync(file)) {
      const query = `SELECT ?p WHERE { ?p wikibase:sitelinks ${n} ; wdt:P31 wd:${PAINTING} }`;
      writeFileSync(file, await sparqlCsv(query));
      console.log(`sitelinks=${n}: fetched`);
      await sleep(500);
    }
  }
  // Other painted works (series, frescoes, altarpieces): few enough items for
  // a single range query.
  const extra = path.join(SITELINKS_DIR, "extra.csv");
  if (!existsSync(extra)) {
    const query = `SELECT DISTINCT ?p ?sl WHERE { VALUES ?t { ${EXTRA_CLASSES.map((c) => `wd:${c}`).join(" ")} } ?p wdt:P31 ?t ; wikibase:sitelinks ?sl . FILTER(?sl >= ${MIN_SITELINKS}) }`;
    writeFileSync(extra, await sparqlCsv(query));
    console.log("extra classes: fetched");
  }
  return loadSitelinks();
}

/** Keep the best-ranked statements only (preferred if any, else normal). */
function reduceClaims(claims: any, props: string[]): Record<string, Value[]> {
  const out: Record<string, Value[]> = {};
  for (const prop of props) {
    const statements: any[] = (claims?.[prop] ?? []).filter(
      (s: any) => s.rank !== "deprecated" && s.mainsnak?.snaktype === "value",
    );
    const preferred = statements.filter((s) => s.rank === "preferred");
    const values: Value[] = [];
    for (const s of preferred.length ? preferred : statements) {
      const v = s.mainsnak.datavalue;
      if (v.type === "wikibase-entityid") values.push({ id: v.value.id });
      else if (v.type === "time")
        values.push({ time: v.value.time, precision: v.value.precision });
      else if (v.type === "string") values.push({ text: v.value });
    }
    if (values.length) out[prop] = values;
  }
  return out;
}

async function fetchEntities(
  ids: string[],
  props: string[],
  store: Record<string, RawEntity>,
): Promise<void> {
  const missing = ids.filter((id) => !store[id]);
  for (let i = 0; i < missing.length; i += 50) {
    const batch = missing.slice(i, i + 50);
    const params = new URLSearchParams({
      action: "wbgetentities",
      ids: batch.join("|"),
      props: "labels|claims",
      languages: "fr|en|mul",
      format: "json",
      maxlag: "5",
    });
    const json = JSON.parse(await request(`${API}?${params}`, {}));
    if (json.error) throw new Error(JSON.stringify(json.error));
    for (const id of batch) {
      const e = json.entities?.[id];
      // Redirected items come back under their target id: keep the asked id.
      const target = e ?? Object.values(json.entities).find((x: any) =>
        x.redirects?.from === id,
      );
      if (!target || (target as any).missing !== undefined) continue;
      const t = target as any;
      store[id] = {
        id,
        labels: {
          fr: t.labels?.fr?.value,
          en: t.labels?.en?.value,
          mul: t.labels?.mul?.value,
        },
        claims: reduceClaims(t.claims, props),
      };
    }
    console.log(`entities: ${Math.min(i + 50, missing.length)}/${missing.length}`);
    if ((i / 50) % 10 === 9) writeFileSync(ENTITIES_FILE, JSON.stringify(store));
    await sleep(1000);
  }
  writeFileSync(ENTITIES_FILE, JSON.stringify(store));
}

function referenced(entities: RawEntity[], props: string[]): string[] {
  const ids = new Set<string>();
  for (const e of entities)
    for (const p of props)
      for (const v of e.claims[p] ?? []) if ("id" in v) ids.add(v.id);
  return [...ids];
}

async function main() {
  mkdirSync(CACHE, { recursive: true });
  const paintings = await listPaintings();
  console.log(`${paintings.size} paintings with >= ${MIN_SITELINKS} sitelinks`);

  const store: Record<string, RawEntity> = existsSync(ENTITIES_FILE)
    ? JSON.parse(readFileSync(ENTITIES_FILE, "utf8"))
    : {};

  const ids = [...paintings.keys()];
  await fetchEntities(ids, PAINTING_PROPS, store);
  for (const id of ids) if (store[id]) store[id].sitelinks = paintings.get(id);

  const paintingEntities = ids.map((id) => store[id]).filter(Boolean);
  const level1 = [...referenced(paintingEntities, FOLLOW), ...Object.values(MUSEUM_ALIASES)];
  await fetchEntities(level1, REF_PROPS, store);
  const creators = referenced(paintingEntities, ["P170"])
    .map((id) => store[id])
    .filter(Boolean);
  await fetchEntities(referenced(creators, FOLLOW_REF), REF_PROPS, store);
  // Countries of birthplaces.
  const places = referenced(creators, ["P19"]).map((id) => store[id]).filter(Boolean);
  await fetchEntities(referenced(places, ["P17"]), REF_PROPS, store);

  writeFileSync(ENTITIES_FILE, JSON.stringify(store));
  console.log(`done: ${Object.keys(store).length} entities cached`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
