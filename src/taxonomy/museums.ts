/**
 * Wikidata sometimes records a museum department as the collection (P195).
 * Departments listed here are replaced by their museum.
 */
export const MUSEUM_ALIASES: Record<string, string> = {
  Q3044768: "Q19675", // Department of Paintings of the Louvre -> Louvre
  Q3044753: "Q19675", // Department of Prints and Drawings of the Louvre -> Louvre
};
