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
 * An image is matched whole, `[img]` to `[/img]`, because the address between the tags is not text
 * anyone reads: stripping only the tags left a run of URLs wherever an author put a row of badge
 * images. It is tried first, so it wins over the bare `[img]` tag, which still strips an image that
 * is never closed. The address cannot hold a bracket, so an unclosed `[img]` never takes the text up
 * to a later image with it.
 *
 * Images and both kinds of tag share one pattern so the loop below is a single replace fed its own
 * output. Split into chained replaces, a later one never reads its own result, so neither a reader
 * nor CodeQL's incomplete-sanitization check can see that it runs until nothing is left.
 */
const TAG =
  /(\[img(?:=[^\]]*)?\][^[\]]*\[\/img\])|\[(\/?)(?:(table)(?:\s+[a-z]+=[^\s\]]*)*|(h[1-3]|b|u|i|strike|spoiler|noparse|hr|url|list|olist|quote|code|tr|th|td|img|previewyoutube|\*)(?:=[^\]]*)?)\]|<\/?[a-z][^>]*>/gi;

/**
 * Steam tags that stand between blocks of text. Descriptions reach this module as one line (the scan
 * collapses their whitespace), so removing one of these outright runs the words around it together.
 */
const BLOCK_TAGS = new Set("table tr th td h1 h2 h3 hr list olist quote code img previewyoutube".split(" "));

/**
 * A list item's bullet. The space after it does not break, so a wrapped line cannot end in a bullet
 * whose item starts on the next line.
 */
const BULLET = "•\u00a0";

/** What a match leaves behind: a bullet for a list item, a space for an image or block tag, else nothing. */
function leftBehind(_tag: string, image?: string, closing?: string, table?: string, name?: string): string {
  if (image) return " ";
  const tag = (table ?? name)?.toLowerCase();
  // Steam never closes a list item, but some authors write [/*] anyway. It ends an item, it does not start one.
  if (tag === "*") return closing ? " " : ` ${BULLET}`;
  return tag !== undefined && BLOCK_TAGS.has(tag) ? " " : "";
}

/**
 * The description with its markup stripped, the spaces that leaves behind collapsed, and runs of
 * blank lines collapsed. An author's own space after a list item's bullet goes too, or the line could
 * still break between the bullet and its item.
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
    .replace(/•\u00a0[ \t]+/g, BULLET)
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
