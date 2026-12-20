import { describe, expect, it } from "vitest";
import { cleanDescription } from "./description";

describe("cleanDescription", () => {
  it("strips BBCode and HTML-like tags but keeps the text inside them", () => {
    expect(cleanDescription("[b]Bold[/b] and [url=https://example.com]a link[/url]")).toBe("Bold and a link");
    expect(cleanDescription("<color=#ff0000>Red</color> <b>text</b>")).toBe("Red text");
  });

  it("does not leave a tag behind when removing one joins the text around it into another", () => {
    // One pass removed the inner <b> of <<b>b> and printed the <b> it left behind. BBCode did the
    // same, and so did HTML hiding inside BBCode, because the BBCode pass had already run.
    expect(cleanDescription("<<b>b>Bold<</b>/b>")).toBe("Bold");
    expect(cleanDescription("[[b]b]Bold[/[/b]b]")).toBe("Bold");
    expect(cleanDescription("[<b>b]Bold")).toBe("Bold");
  });

  it("keeps brackets that are not tags", () => {
    expect(cleanDescription("Costs < 5 silver, > 2 per tile [1.6]")).toBe(
      "Costs < 5 silver, > 2 per tile [1.6]",
    );
  });

  it("collapses the blank lines a stripped tag leaves behind", () => {
    expect(cleanDescription("[b]Title[/b]\n\n\n\nBody\n")).toBe("Title\n\nBody");
  });
});
