/**
 * Workshop descriptions, as the text a player reads.
 *
 * RimWorld descriptions are rich text, not plain text. Authors write real markup in them and the
 * game renders a subset. Stripping the tags is closer to what the player sees on the Workshop page
 * than printing them raw, and safer than trying to render markup nobody validated.
 */

/**
 * One tag of either kind: one of Steam's formatting tags (`[b]`, `[h1]`, `[*]`, `[/url]`, `[url=...]`,
 * `[table noborder=1]`) or HTML-like (`<b>`, `</color>`, `<color=#fff>`).
 *
 * Only the tag names Steam renders count as BBCode. Any other bracketed word, such as a mod tag like
 * `[KV]`, a game version like `[B18]` or `[1.6]`, or an aside like `[I agree]`, is the author's own
 * text, and stripping it would cut words out of the description.
 *
 * Both kinds share one pattern so the loop below is a single replace fed its own output. Split into
 * two chained replaces, the second one never reads its own result, so neither a reader nor CodeQL's
 * incomplete-sanitization check can see that it runs until nothing is left.
 */
const TAG =
  /\[(\/?)(?:(table)(?:\s+[a-z]+=[^\s\]]*)*|(h[1-3]|b|u|i|strike|spoiler|noparse|hr|url|list|olist|quote|code|tr|th|td|img|previewyoutube|\*)(?:=[^\]]*)?)\]|<\/?[a-z][^>]*>/gi;

/**
 * Steam tags that stand between blocks of text. Descriptions reach this module as one line (the scan
 * collapses their whitespace), so removing one of these outright runs the words around it together.
 */
const BLOCK_TAGS = new Set("table tr th td h1 h2 h3 hr list olist quote code img previewyoutube".split(" "));

/** What a stripped tag leaves behind: a bullet for a list item, a space for a block tag, else nothing. */
function leftBehind(_tag: string, closing?: string, table?: string, name?: string): string {
  const tag = (table ?? name)?.toLowerCase();
  // Steam never closes a list item, but some authors write [/*] anyway. It ends an item, it does not start one.
  if (tag === "*") return closing ? " " : " • ";
  return tag !== undefined && BLOCK_TAGS.has(tag) ? " " : "";
}

/**
 * The description with its markup stripped, the spaces that leaves behind collapsed, and runs of
 * blank lines collapsed.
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
    text = text.replace(TAG, leftBehind);
  } while (text !== previous);
  return text
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
