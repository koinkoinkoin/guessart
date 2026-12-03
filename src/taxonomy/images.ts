/**
 * Replacement Wikimedia Commons files for works whose Wikidata image (P18)
 * cannot be used. Keyed by Wikidata id. Keep this list short and justified.
 */
export const IMAGE_OVERRIDES: Record<string, string> = {
  // The Starry Night: the P18 file is a 1.5-gigapixel scan that Wikimedia
  // refuses to thumbnail ("original too large").
  Q45585: "VanGogh-starry night.jpg",
};
