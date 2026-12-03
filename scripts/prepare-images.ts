/**
 * Stage 3 of data preparation: images of the daily targets.
 *
 * Walks the target candidates of data/paintings.json (most linked first) and,
 * for each, reads the file's licence on Wikimedia Commons. Files that are not
 * public domain / CC0, or too small, are skipped. For the first
 * CONFIG.data.targetCount accepted works it downloads the image and writes:
 *   - one pixelated PNG per tier (longer side = number of blocks),
 *   - the full image shown once the game is over,
 * under public/t/, with names derived from a private salt so that they cannot
 * be guessed, and data/images.json (server-side only) with the file names,
 * source and licence of every image.
 *
 * Behind an HTTPS proxy, run with NODE_USE_ENV_PROXY=1.
 */
import { createHash, createHmac, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { CONFIG } from "../src/config.ts";
import { download, request, sleep } from "./lib/http.ts";
import type { Painting } from "./build-dataset.ts";

const API = "https://commons.wikimedia.org/w/api.php";
const CACHE = path.join("data", ".cache");
const INFO_FILE = path.join(CACHE, "commons-info.json");
const IMAGE_CACHE = path.join(CACHE, "images");
const SALT_FILE = path.join(CACHE, "tier-salt");
const OUT_DIR = path.join("public", "t");
const OUT_FILE = path.join("data", "images.json");

/** Reject images whose longer side is below this. */
const MIN_SIZE = 600;
/** Commons machine-readable licence codes accepted for targets. */
const ACCEPTED_LICENCE = /^(pd|cc0)$/i;

interface CommonsInfo {
  missing?: boolean;
  thumbUrl?: string;
  thumbWidth?: number;
  thumbHeight?: number;
  pageUrl?: string;
  width?: number;
  height?: number;
  mime?: string;
  licence?: string;
  licenceName?: string;
  licenceUrl?: string;
  author?: string;
  credit?: string;
}

export interface ImageRecord {
  /** Wikimedia Commons file name. */
  file: string;
  /** Commons description page (source). */
  source: string;
  licence: string;
  licenceUrl: string | null;
  /** Author and credit as stated on Commons (plain text). */
  author: string | null;
  credit: string | null;
  /** Size of the full image. */
  width: number;
  height: number;
  /** File names under public/t/, one per tier, then the full image. */
  tiers: string[];
  full: string;
}

const text = (html: string | undefined): string | undefined =>
  html
    ?.replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim() || undefined;

/**
 * Wikimedia throttles downloads of originals and of non-standard thumbnail
 * sizes: only the standard widths below are fetched.
 */
const STANDARD_WIDTHS = [1280, 960, 500];

async function queryInfo(files: string[], width: number): Promise<Record<string, CommonsInfo>> {
  const out: Record<string, CommonsInfo> = {};
  for (let i = 0; i < files.length; i += 50) {
    const batch = files.slice(i, i + 50);
    const params = new URLSearchParams({
      action: "query",
      titles: batch.map((f) => `File:${f}`).join("|"),
      prop: "imageinfo",
      iiprop: "url|size|mime|extmetadata",
      iiurlwidth: String(width),
      iiextmetadatafilter: "License|LicenseShortName|LicenseUrl|Artist|Credit",
      format: "json",
      formatversion: "2",
      maxlag: "5",
    });
    const json = JSON.parse(await request(API, { method: "POST", body: params }));
    if (json.error) throw new Error(JSON.stringify(json.error));
    const renamed = new Map<string, string>(
      (json.query.normalized ?? []).map((n: any) => [n.to, n.from]),
    );
    for (const page of json.query.pages) {
      const asked = (renamed.get(page.title) ?? page.title).replace(/^File:/, "");
      const ii = page.imageinfo?.[0];
      if (!ii) {
        out[asked] = { missing: true };
        continue;
      }
      const meta = ii.extmetadata ?? {};
      out[asked] = {
        // A real thumbnail only: when the original is not wider than the
        // requested width, the API hands back the original itself.
        thumbUrl: ii.width > width ? ii.thumburl : undefined,
        thumbWidth: ii.thumbwidth,
        thumbHeight: ii.thumbheight,
        pageUrl: ii.descriptionurl,
        width: ii.width,
        height: ii.height,
        mime: ii.mime,
        licence: meta.License?.value,
        licenceName: text(meta.LicenseShortName?.value),
        licenceUrl: meta.LicenseUrl?.value,
        author: text(meta.Artist?.value),
        credit: text(meta.Credit?.value),
      };
    }
    await sleep(1000);
  }
  return out;
}

/** Licence and thumbnail of each file, at the largest standard width below its own. */
async function commonsInfo(files: string[], cache: Record<string, CommonsInfo>) {
  let pending = files.filter((f) => !cache[f]);
  for (const width of STANDARD_WIDTHS) {
    if (!pending.length) break;
    const found = await queryInfo(pending, width);
    for (const f of pending) if (found[f]) cache[f] = found[f];
    pending = pending.filter((f) => found[f] && !found[f].missing && !found[f].thumbUrl);
  }
  writeFileSync(INFO_FILE, JSON.stringify(cache));
  console.log(`commons info: +${files.length}`);
}

function salt(): string {
  if (process.env.TIER_SALT) return process.env.TIER_SALT;
  if (!existsSync(SALT_FILE)) writeFileSync(SALT_FILE, randomBytes(32).toString("hex"));
  return readFileSync(SALT_FILE, "utf8").trim();
}

async function main() {
  mkdirSync(IMAGE_CACHE, { recursive: true });
  const paintings: Painting[] = JSON.parse(readFileSync(path.join("data", "paintings.json"), "utf8"));
  const candidates = paintings.filter((p) => p.candidate && p.image);
  const cache: Record<string, CommonsInfo> = existsSync(INFO_FILE)
    ? JSON.parse(readFileSync(INFO_FILE, "utf8"))
    : {};
  const secret = salt();
  const name = (id: string, part: string) =>
    createHmac("sha256", secret).update(`${id}:${part}`).digest("hex").slice(0, 24);

  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(OUT_DIR, { recursive: true });

  const records: Record<string, ImageRecord> = {};
  const rejected: Record<string, number> = {};
  const reject = (p: Painting, reason: string) => {
    rejected[reason] = (rejected[reason] ?? 0) + 1;
    console.log(`  skip ${p.id} (${p.title.en}): ${reason}`);
  };

  for (let i = 0; i < candidates.length; i++) {
    if (Object.keys(records).length >= CONFIG.data.targetCount) break;
    const p = candidates[i];
    // Licence metadata is fetched lazily, 50 candidates at a time.
    if (!cache[p.image!])
      await commonsInfo(candidates.slice(i, i + 50).map((c) => c.image!), cache);
    const info = cache[p.image!];
    if (!info || info.missing) { reject(p, "file not found on Commons"); continue; }
    if (!info.licence || !ACCEPTED_LICENCE.test(info.licence)) { reject(p, `licence ${info.licence ?? "unknown"}`); continue; }
    if (!info.thumbUrl || Math.max(info.thumbWidth ?? 0, info.thumbHeight ?? 0) < MIN_SIZE) { reject(p, "image too small"); continue; }

    const cached = path.join(IMAGE_CACHE, createHash("sha1").update(p.image!).digest("hex"));
    if (!existsSync(cached)) {
      try {
        writeFileSync(cached, await download(info.thumbUrl));
      } catch (err) {
        reject(p, `download failed (${(err as Error).message})`);
        continue;
      }
      await sleep(3000); // thumbnails are heavily rate limited
    }

    const source = sharp(readFileSync(cached)).rotate().flatten({ background: "#ffffff" });
    const meta = await sharp(readFileSync(cached)).metadata();
    const [w, h] = [meta.width!, meta.height!];
    const fit = (longer: number): [number, number] =>
      w >= h
        ? [longer, Math.max(1, Math.round((longer * h) / w))]
        : [Math.max(1, Math.round((longer * w) / h)), longer];

    const tiers: string[] = [];
    for (const blocks of CONFIG.tiers) {
      const [tw, th] = fit(blocks);
      const file = `${name(p.id, String(blocks))}.png`;
      await source
        .clone()
        .resize(tw, th, { fit: "fill", kernel: "linear" })
        .png({ compressionLevel: 9 })
        .toFile(path.join(OUT_DIR, file));
      tiers.push(file);
    }
    const [fw, fh] = fit(Math.min(CONFIG.data.fullImageSize, Math.max(w, h)));
    const full = `${name(p.id, "full")}.jpg`;
    await source
      .clone()
      .resize(fw, fh, { fit: "fill" })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(path.join(OUT_DIR, full));

    records[p.id] = {
      file: p.image!,
      source: info.pageUrl!,
      licence: info.licenceName ?? info.licence,
      licenceUrl: info.licenceUrl ?? null,
      author: info.author ?? null,
      credit: info.credit ?? null,
      width: fw,
      height: fh,
      tiers,
      full,
    };
    const done = Object.keys(records).length;
    if (done % 25 === 0) console.log(`images: ${done}/${CONFIG.data.targetCount}`);
  }

  const sorted = Object.fromEntries(Object.entries(records).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(OUT_FILE, JSON.stringify(sorted, null, 1) + "\n");
  console.log(`\ntargets with images: ${Object.keys(records).length}`);
  console.log("skipped:", rejected);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
