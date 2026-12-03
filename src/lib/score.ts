/**
 * Scoring of a guess against the target. Pure functions, server-side only in
 * the game (the browser never sees the target's axes).
 */
import { CONFIG } from "../config.ts";
import { AREAS, type CountryId } from "../taxonomy/countries.ts";
import { RELATED_MOVEMENTS, type MovementId } from "../taxonomy/movements.ts";
import type { GenreId } from "../taxonomy/genres.ts";

/** The five axes of a work. Empty or null means unknown. */
export interface Axes {
  artistIds: string[];
  year: number | null;
  countries: CountryId[];
  movements: MovementId[];
  genres: GenreId[];
}

/** "unknown": the guess has no data on this axis (scores 0). */
export type Level = "exact" | "close" | "far" | "unknown";

export interface Feedback {
  artist: Level;
  movement: Level;
  period: Level;
  /** Where the target lies relative to the guess; null when exact or unknown. */
  periodDirection: "earlier" | "later" | null;
  region: Level;
  genre: Level;
  /** 0 to 100. */
  score: number;
}

const overlap = <T>(a: readonly T[], b: readonly T[]) => a.some((x) => b.includes(x));

const related = new Set(RELATED_MOVEMENTS.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
export const movementsRelated = (a: MovementId, b: MovementId) => related.has(`${a}|${b}`);

export function countriesClose(a: CountryId, b: CountryId): boolean {
  return Object.values(AREAS).some((area) => {
    const members: readonly CountryId[] = area.countries;
    return members.includes(a) && members.includes(b);
  });
}

function setLevel<T>(
  guess: readonly T[],
  target: readonly T[],
  close?: (a: T, b: T) => boolean,
): Level {
  if (!guess.length || !target.length) return "unknown";
  if (overlap(guess, target)) return "exact";
  if (close && guess.some((g) => target.some((t) => close(g, t)))) return "close";
  return "far";
}

export function scoreGuess(guess: Axes, target: Axes): Feedback {
  const { weights, closeFactor, period } = CONFIG;
  const points = (level: Level, weight: number, factor = 0) =>
    level === "exact" ? weight : level === "close" ? weight * factor : 0;

  const artist = setLevel(guess.artistIds, target.artistIds);
  const movement = setLevel(guess.movements, target.movements, movementsRelated);
  const region = setLevel(guess.countries, target.countries, countriesClose);
  const genre = setLevel(guess.genres, target.genres);

  let periodLevel: Level = "unknown";
  let periodDirection: Feedback["periodDirection"] = null;
  let periodPoints = 0;
  if (guess.year !== null && target.year !== null) {
    const gap = Math.abs(guess.year - target.year);
    periodLevel = gap <= period.exactYears ? "exact" : gap <= period.closeYears ? "close" : "far";
    if (periodLevel !== "exact") periodDirection = target.year < guess.year ? "earlier" : "later";
    periodPoints = weights.period * Math.max(0, 1 - gap / period.zeroAtYears);
  }

  const score =
    points(artist, weights.artist) +
    points(movement, weights.movement, closeFactor.movement) +
    periodPoints +
    points(region, weights.region, closeFactor.region) +
    points(genre, weights.genre);

  return { artist, movement, period: periodLevel, periodDirection, region, genre, score: Math.round(score) };
}

/** Highest tier index unlocked by a score alone. */
export function tierForScore(score: number): number {
  let tier = 0;
  CONFIG.tierThresholds.forEach((min, i) => {
    if (score >= min) tier = i;
  });
  return tier;
}

/**
 * Tier index reached after a sequence of guess scores: driven by the best
 * score so far, never going down, and gaining at least one tier per guess.
 * Before any guess the image is a single block (tier 0).
 */
export function tierAfter(scores: readonly number[]): number {
  const last = CONFIG.tiers.length - 1;
  let tier = 0;
  let best = 0;
  for (const score of scores) {
    best = Math.max(best, score);
    tier = Math.min(last, Math.max(tier + 1, tierForScore(best)));
  }
  return tier;
}
