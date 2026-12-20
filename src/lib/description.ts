/**
 * Workshop descriptions, as the text a player reads.
 *
 * RimWorld descriptions are rich text, not plain text. Authors write real markup in them and the
 * game renders a subset. Stripping the tags is closer to what the player sees on the Workshop page
 * than printing them raw, and safer than trying to render markup nobody validated.
 */

/**
 * One tag of either kind: BBCode (`[b]`, `[/url]`, `[url=...]`) or HTML-like (`<b>`, `</color>`,
 * `<color=#fff>`).
 *
 * Both kinds share one pattern so the loop below is a single replace fed its own output. Split into
 * two chained replaces, the second one never reads its own result, so neither a reader nor CodeQL's
 * incomplete-sanitization check can see that it runs until nothing is left.
 */
const TAG = /\[\/?[a-z]+(?:=[^\]]*)?\]|<\/?[a-z][^>]*>/gi;

/**
 * The description with its markup stripped and runs of blank lines collapsed.
 *
 * Stripping repeats until nothing changes, because removing a tag joins the text on either side of
 * it and that can spell a new tag: one pass over `<<b>b>` removes the inner `<b>` and prints the
 * `<b>` it leaves behind.
 */
export function cleanDescription(description: string): string {
  let text = description;
  let previous: string;
  do {
    previous = text;
    text = text.replace(TAG, "");
  } while (text !== previous);
  return text.replace(/\n{3,}/g, "\n\n").trim();
}
