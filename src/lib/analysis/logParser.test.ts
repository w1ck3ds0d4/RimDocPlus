import { describe, expect, it } from "vitest";
import { analyzeLog, findingsFromLog } from "./logParser";

function findingFor(line: (n: number) => string, total: number) {
  const log = Array.from({ length: total }, (_, n) => line(n)).join("\n");
  const findings = findingsFromLog(analyzeLog(log), []);
  expect(findings).toHaveLength(1);
  return findings[0];
}

describe("def findings with more names than are listed", () => {
  it.each([
    ["rejected defs", (n: number) => `Config error in Def_${n}: has no label`, "60 defs rejected"],
    [
      "defs wanting one missing def",
      (n: number) =>
        `Could not resolve cross-reference: No Verse.SoundDef named Gone found to give to Verse.ThingDef Def_${n}`,
      "wanted by 60 defs",
    ],
    [
      "types loading assets early",
      (n: number) => `Type Def_${n} probably needs a StaticConstructorOnStartup attribute`,
      "60 types load",
    ],
  ])("counts all %s", (_, line, title) => {
    const finding = findingFor(line, 60);

    expect(finding.title).toContain(title);
    expect(finding.count).toBe(60);
    expect(finding.detail).toContain("Def_39");
    expect(finding.detail).not.toContain("Def_40");
    expect(finding.detail).toContain("and 20 more");
  });
});
