import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { loadGoldSet, overlaps, rate, scoreDocument, specialClasses } from "../eval/lib";

const docs = loadGoldSet(join(__dirname, "..", "eval", "gold-set", "corpus"));

function count(hay: string, needle: string): number {
  let n = 0;
  for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + 1)) n++;
  return n;
}

describe("eval gold set", () => {
  it("loads all nine documents", () => expect(docs).toHaveLength(9));

  for (const doc of docs) {
    it(`${doc.id}: every planted and harmless sentence appears exactly once, character for character`, () => {
      for (const p of doc.planted) expect(count(doc.text, p.sourceSentence), `${doc.id} ${p.id}`).toBe(1);
      for (const s of doc.unusualButHarmless) expect(count(doc.text, s), `${doc.id} unusualButHarmless`).toBe(1);
    });
  }
});

describe("eval scoring", () => {
  const doc = docs.find((d) => d.id === "offer-letter")!;
  const nonCompete = doc.planted.find((p) => p.clauseType === "non-compete")!;

  it("counts a flag whose quote overlaps the planted sentence, and reports the type separately", () => {
    const quote = nonCompete.sourceSentence.slice(0, 60);
    expect(overlaps(doc.text, quote, nonCompete.sourceSentence)).toBe(true);
    const score = scoreDocument(doc, [{ id: "f1", kind: "risk", clauseType: "undefined-scope", severity: "serious", sourceSentence: quote }], []);
    const result = score.planted.find((p) => p.id === nonCompete.id)!;
    expect(result.found).toBe(true);
    expect(result.typeCorrect).toBe(false);
  });

  it("never counts an out-of-scope planted clause in recall", () => {
    const score = scoreDocument(doc, [], []);
    expect(score.planted.some((p) => !p.inScope)).toBe(true);
    expect(score.planted.filter((p) => p.inScope).every((p) => !p.found)).toBe(true);
  });

  it("detects the special character classes", () => {
    expect(specialClasses("it’s a — test")).toEqual(["curly quote or apostrophe", "em dash"]);
    expect(specialClasses("plain text")).toEqual([]);
    expect(rate(1, 4)).toBe("1/4 (25.0%)");
  });
});
