/**
 * Single place for every tunable of the game. These values are starting
 * points and are meant to be calibrated by playing.
 */
export const CONFIG = {
  /** Guesses allowed per day. */
  maxGuesses: 10,

  /** Axis weights; they add up to 100. */
  weights: { artist: 30, movement: 25, period: 20, region: 15, genre: 10 },

  /** Share of an axis weight granted for a "close" match. */
  closeFactor: { movement: 0.5, region: 0.5 },

  period: {
    /** Feedback: "exact" within this many years. */
    exactYears: 10,
    /** Feedback: "close" within this many years. */
    closeYears: 50,
    /** Score decreases linearly down to 0 at this gap. */
    zeroAtYears: 150,
  },

  /** Image resolution tiers: number of blocks along the longer side. */
  tiers: [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64],

  /**
   * Minimum best score needed to unlock each tier (same length as `tiers`).
   * Each guess also unlocks at least one more tier.
   */
  tierThresholds: [0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 82, 92],

  data: {
    /** Guessable corpus: works with at least this many Wikipedia sitelinks. */
    minSitelinksGuessable: 6,
    /** Number of daily targets. */
    targetCount: 400,
    /** Maximum number of targets by the same artist. */
    maxTargetsPerArtist: 8,
    /** Longer side, in pixels, of the full image shown at the end. */
    fullImageSize: 1024,
  },
} as const;
