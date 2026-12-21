import { describe, expect, it } from "vitest";
import { cleanDescription } from "./description";

describe("cleanDescription", () => {
  it("strips BBCode and HTML-like tags but keeps the text inside them", () => {
    expect(cleanDescription("[b]Bold[/b] and [url=https://example.com]a link[/url]")).toBe("Bold and a link");
    expect(cleanDescription("<color=#ff0000>Red</color> <b>text</b>")).toBe("Red text");
  });

  it("strips Steam's heading, list and table tags instead of printing them", () => {
    // The tag pattern only knew names made of letters, so [h1] to [h3] and [*] reached the reader raw.
    expect(cleanDescription("[H2]Setup[/H2] [olist][*]One[*]Two[/olist] Done")).toBe(
      "Setup •\u00a0One •\u00a0Two Done",
    );
    expect(cleanDescription("[table noborder=1][tr][th]Mod[/th][th]Status[/th][/tr][/table]")).toBe(
      "Mod Status",
    );
  });

  it("does not print an image's address", () => {
    // Stripping only the tags left the address, so a row of badge images showed as a run of URLs.
    expect(cleanDescription("[img]https://example.com/banner.png[/img]Intro")).toBe("Intro");
    expect(cleanDescription("[url=https://example.com][img]shot.png[/img][/url] Next")).toBe("Next");
    expect(cleanDescription("[IMG]a.png[/IMG][img]b.png[/img]Text")).toBe("Text");
  });

  it("keeps the text after an image tag that is never closed", () => {
    // Matched up to any later [/img], an unclosed [img] would take the text after it along with the image.
    expect(cleanDescription("[img]Not an image, so the text goes on")).toBe(
      "Not an image, so the text goes on",
    );
    expect(cleanDescription("[img]Text [img]b.png[/img] more")).toBe("Text more");
  });

  it("does not run words together where a heading or list item was removed", () => {
    // Descriptions arrive as one line, so authors' headings and list items often have no space around them.
    expect(cleanDescription("[h1]Intro[/h1]Body")).toBe("Intro Body");
    expect(cleanDescription("[list][*]One[*]Two[/list]")).toBe("•\u00a0One •\u00a0Two");
  });

  it("does not let a wrapped line end in a bullet", () => {
    // A plain space after the bullet gave the line a place to break, leaving the item on the next line.
    expect(cleanDescription("[list][*] One [*]  Two[/list]")).toBe("•\u00a0One •\u00a0Two");
  });

  it("does not print an extra bullet where an author closed a list item", () => {
    // Steam never closes [*], but some authors write [/*]. It ends an item, so it must not show as a new one.
    expect(cleanDescription("[list][*]One[/*][*]Two[/*][/list]")).toBe("•\u00a0One •\u00a0Two");
    expect(cleanDescription("[*]Item[/*]Next")).toBe("•\u00a0Item Next");
  });

  it("does not leave a tag behind when removing one joins the text around it into another", () => {
    // One pass removed the inner <b> of <<b>b> and printed the <b> it left behind. BBCode did the
    // same, and so did HTML hiding inside BBCode, because the BBCode pass had already run.
    expect(cleanDescription("<<b>b>Bold<</b>/b>")).toBe("Bold");
    expect(cleanDescription("[[b]b]Bold[/[/b]b]")).toBe("Bold");
    expect(cleanDescription("[<b>b]Bold")).toBe("Bold");
    expect(cleanDescription("[[h1]h1]Title")).not.toContain("[h1]");
  });

  it("keeps brackets that are not tags", () => {
    expect(cleanDescription("Costs < 5 silver, > 2 per tile [1.6]")).toBe(
      "Costs < 5 silver, > 2 per tile [1.6]",
    );
    // Any all-letter word in brackets used to count as a tag, which cut mod tags out of descriptions.
    expect(cleanDescription("Needs [KV] Rimefeller, made for [B18]. [I agree] [Table of contents]")).toBe(
      "Needs [KV] Rimefeller, made for [B18]. [I agree] [Table of contents]",
    );
  });

  it("collapses the blank lines a stripped tag leaves behind", () => {
    expect(cleanDescription("[b]Title[/b]\n\n\n\nBody\n")).toBe("Title\n\nBody");
  });
});
