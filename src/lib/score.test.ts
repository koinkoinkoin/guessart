import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../config.ts";
import { scoreGuess, tierAfter, tierForScore, type Axes } from "./score.ts";

interface Record_ {
  id: string;
  artists: { id: string }[];
  year: number | null;
  countries: Axes["countries"];
  movements: Axes["movements"];
  genres: Axes["genres"];
}
const paintings: Record_[] = JSON.parse(readFileSync("data/paintings.json", "utf8"));
const axes = (id: string): Axes => {
  const p = paintings.find((x) => x.id === id);
  if (!p) throw new Error(`${id} missing from data/paintings.json`);
  return { artistIds: p.artists.map((a) => a.id), year: p.year, countries: p.countries, movements: p.movements, genres: p.genres };
};

// Real records from the dataset.
const WATER_LILIES = "Q1189907"; // Les Nymphéas, Claude Monet (series)
const GUERNICA = "Q175036"; // Pablo Picasso, 1937
const WOMAN_WITH_A_PARASOL = "Q2395218"; // Claude Monet, 1875

const base: Axes = { artistIds: ["A"], year: 1900, countries: ["FR"], movements: ["impressionism"], genres: ["landscape"] };

describe("scoreGuess", () => {
  it("weights add up to 100 and an identical work scores 100", () => {
    expect(Object.values(CONFIG.weights).reduce((a, b) => a + b, 0)).toBe(100);
    expect(scoreGuess(base, base).score).toBe(100);
  });

  it("Guernica barely helps when the target is the Water Lilies", () => {
    const f = scoreGuess(axes(GUERNICA), axes(WATER_LILIES));
    expect(f.artist).toBe("far");
    expect(f.movement).toBe("far");
    expect(f.region).toBe("close"); // Spain and France share an area
    expect(f.period).toBe("close");
    expect(f.periodDirection).toBe("earlier");
    expect(f.genre).toBe("far");
    expect(f.score).toBeGreaterThan(10);
    expect(f.score).toBeLessThan(35);
  });

  it("Woman with a Parasol helps a lot when the target is the Water Lilies", () => {
    const f = scoreGuess(axes(WOMAN_WITH_A_PARASOL), axes(WATER_LILIES));
    expect(f.artist).toBe("exact");
    expect(f.movement).toBe("exact");
    expect(f.region).toBe("exact");
    expect(f.periodDirection).toBe("later");
    expect(f.score).toBeGreaterThan(80);
  });

  it("ranks the two guesses in the expected order", () => {
    const target = axes(WATER_LILIES);
    expect(scoreGuess(axes(WOMAN_WITH_A_PARASOL), target).score).toBeGreaterThan(
      scoreGuess(axes(GUERNICA), target).score + 40,
    );
  });

  it("period decreases linearly to zero at the configured gap", () => {
    const only = (year: number) =>
      scoreGuess({ artistIds: ["B"], year, countries: ["JP"], movements: ["rimpa"], genres: ["portrait"] }, base);
    expect(only(1900).score).toBe(CONFIG.weights.period);
    expect(only(1900 - CONFIG.period.zeroAtYears / 2).score).toBe(CONFIG.weights.period / 2);
    expect(only(1900 - CONFIG.period.zeroAtYears).score).toBe(0);
    expect(only(1200).score).toBe(0);
    expect(only(1905).period).toBe("exact");
    expect(only(1860).period).toBe("close");
    expect(only(1700).period).toBe("far");
    expect(only(1700).periodDirection).toBe("later");
  });

  it("related movements and shared areas are close", () => {
    const f = scoreGuess({ ...base, artistIds: ["B"], movements: ["post-impressionism"], countries: ["NL"] }, base);
    expect(f.movement).toBe("close");
    expect(f.region).toBe("close");
    expect(f.score).toBe(
      CONFIG.weights.movement * CONFIG.closeFactor.movement +
        CONFIG.weights.period +
        CONFIG.weights.region * CONFIG.closeFactor.region +
        CONFIG.weights.genre,
    );
  });

  it("a missing axis is unknown and scores nothing", () => {
    const f = scoreGuess({ ...base, year: null, genres: [] }, base);
    expect(f.period).toBe("unknown");
    expect(f.genre).toBe("unknown");
    expect(f.score).toBe(100 - CONFIG.weights.period - CONFIG.weights.genre);
  });
});

describe("tiers", () => {
  it("config is consistent", () => {
    expect(CONFIG.tierThresholds).toHaveLength(CONFIG.tiers.length);
    expect(CONFIG.tierThresholds[0]).toBe(0);
  });

  it("starts at one block and gains at least one tier per guess", () => {
    expect(tierAfter([])).toBe(0);
    expect(tierAfter([0])).toBe(1);
    expect(tierAfter([0, 0, 0])).toBe(3);
  });

  it("follows the best score and never goes down", () => {
    const high = tierForScore(85);
    expect(tierAfter([85])).toBe(high);
    expect(tierAfter([85, 0])).toBe(high + 1);
    expect(tierAfter([0, 85])).toBe(Math.max(2, high));
  });

  it("is capped at the last tier", () => {
    expect(tierAfter(Array(CONFIG.maxGuesses + 5).fill(100))).toBe(CONFIG.tiers.length - 1);
  });
});
