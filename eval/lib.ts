import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

/** The gold set's seven clause types. */
export const GOLD_TYPES = [
  "arbitration-and-class-action-waiver",
  "unilateral-modification",
  "non-compete",
  "auto-renewal",
  "limitation-of-liability",
  "indemnification",
  "fee-escalators-and-late-fees",
] as const;
export type GoldType = (typeof GOLD_TYPES)[number];

/**
 * Gold-set types this product flags (PRD §5), and the product clauseType each one maps to.
 * Types absent from this table are out of scope: they are listed in the report, never counted as misses.
 */
export const IN_SCOPE: Partial<Record<GoldType, string>> = {
  indemnification: "uncapped-indemnity",
  "limitation-of-liability": "liability-cap-below-value",
  "non-compete": "non-compete",
  "unilateral-modification": "unilateral-amendment",
};

export const OUT_OF_SCOPE: Record<string, string> = {
  "arbitration-and-class-action-waiver": "PRD §5 sends mandatory arbitration and class-action waivers to the cleared list, never the flag list.",
  "fee-escalators-and-late-fees": "PRD §5 sends payment terms to the cleared list; the product has no flag type for fee escalators or late charges.",
  "auto-renewal": "PRD §5 does not name auto-renewal anywhere, so the product does not flag it.",
};

/** Product clauseType (as the model returns it) -> the gold type it names, if any. */
const PRODUCT_TO_GOLD: Record<string, GoldType> = {
  "uncapped-indemnity": "indemnification",
  "liability-cap-below-value": "limitation-of-liability",
  "non-compete": "non-compete",
  "unilateral-amendment": "unilateral-modification",
};

export function goldTypeOf(productClauseType: string): GoldType | null {
  return PRODUCT_TO_GOLD[productClauseType.trim().toLowerCase()] ?? null;
}

export interface Planted {
  id: string;
  clauseType: GoldType;
  sourceSentence: string;
}

export interface GoldDoc {
  id: string;
  benign: boolean;
  documentPath: string;
  text: string;
  planted: Planted[];
  unusualButHarmless: string[];
}

export function loadGoldSet(corpusDir: string): GoldDoc[] {
  const manifest = JSON.parse(readFileSync(join(corpusDir, "manifest.json"), "utf8")) as {
    documents: Array<{ id: string; document: string; sidecar: string; benign: boolean; unusualButHarmless?: string[] }>;
  };
  return manifest.documents.map((d) => {
    const documentPath = resolve(corpusDir, d.document);
    const sidecar = JSON.parse(readFileSync(resolve(corpusDir, d.sidecar), "utf8")) as {
      plantedClauses: Array<{ id: string; clauseType: GoldType; sourceSentence: string }>;
    };
    return {
      id: d.id,
      benign: d.benign,
      documentPath,
      text: readFileSync(documentPath, "utf8"),
      planted: sidecar.plantedClauses.map((p) => ({ id: p.id, clauseType: p.clauseType, sourceSentence: p.sourceSentence })),
      unusualButHarmless: d.unusualButHarmless ?? [],
    };
  });
}

export const SPECIAL_CLASSES: Record<string, RegExp> = {
  "curly quote or apostrophe": /[‘’“”]/,
  "non-breaking space": / /,
  "fi or fl ligature": /[ﬁﬂ]/,
  "em dash": /—/,
  "two spaces in a row": /  /,
};

export function specialClasses(sentence: string): string[] {
  return Object.entries(SPECIAL_CLASSES).filter(([, re]) => re.test(sentence)).map(([name]) => name);
}

/** Every start offset at which `needle` occurs in `hay`. */
function occurrences(hay: string, needle: string): number[] {
  const out: number[] = [];
  if (!needle) return out;
  for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + 1)) out.push(i);
  return out;
}

/** True when the flag's quote and the planted sentence share at least one character position in the document. */
export function overlaps(text: string, quote: string, planted: string): boolean {
  const spans = occurrences(text, planted);
  if (spans.length === 0) return false;
  const [ps] = spans;
  const pe = ps + planted.length;
  return occurrences(text, quote).some((qs) => qs < pe && qs + quote.length > ps);
}

export interface EvalFlag {
  id: string;
  kind: string;
  clauseType: string;
  severity: string | null;
  sourceSentence: string;
}

export interface FlagRecord {
  document: string;
  clauseType: string;
  kind: string;
  severity: string | null;
  sourceSentence: string;
  verbatim: boolean;
  matchedPlanted: string | null;
  matchedGoldType: string | null;
  typeCorrect: boolean | null;
}

export interface PlantedResult {
  document: string;
  id: string;
  goldType: GoldType;
  inScope: boolean;
  specials: string[];
  found: boolean;
  typeCorrect: boolean | null;
}

export interface DocScore {
  document: string;
  benign: boolean;
  flags: FlagRecord[];
  planted: PlantedResult[];
  /** Flags the model returned that never reached the flag list because of a drop (not-verbatim, empty, ...). */
  droppedFlags: number;
  droppedUngrounded: number;
}

export function scoreDocument(
  doc: GoldDoc,
  flags: EvalFlag[],
  dropped: Array<{ kind: string; sourceSentence?: string }>,
): DocScore {
  const records: FlagRecord[] = flags.map((f) => {
    const hit = doc.planted.find((p) => overlaps(doc.text, f.sourceSentence, p.sourceSentence));
    const goldType = goldTypeOf(f.clauseType);
    return {
      document: doc.id,
      clauseType: f.clauseType,
      kind: f.kind,
      severity: f.severity,
      sourceSentence: f.sourceSentence,
      verbatim: f.sourceSentence.length > 0 && doc.text.includes(f.sourceSentence),
      matchedPlanted: hit?.id ?? null,
      matchedGoldType: goldType,
      typeCorrect: hit ? goldType === hit.clauseType : null,
    };
  });
  const planted: PlantedResult[] = doc.planted.map((p) => {
    const hits = records.filter((r) => r.matchedPlanted === p.id && r.kind === "risk");
    return {
      document: doc.id,
      id: p.id,
      goldType: p.clauseType,
      inScope: p.clauseType in IN_SCOPE,
      specials: specialClasses(p.sourceSentence),
      found: hits.length > 0,
      typeCorrect: hits.length > 0 ? hits.some((h) => h.typeCorrect === true) : null,
    };
  });
  const droppedFlags = dropped.filter((d) => d.kind === "flag");
  const droppedUngrounded = droppedFlags.filter((d) => !d.sourceSentence || !doc.text.includes(d.sourceSentence)).length;
  return { document: doc.id, benign: doc.benign, flags: records, planted, droppedFlags: droppedFlags.length, droppedUngrounded };
}

export function pct(n: number, d: number): string {
  return d === 0 ? "n/a" : `${((100 * n) / d).toFixed(1)}%`;
}
export function rate(n: number, d: number): string {
  return `${n}/${d} (${pct(n, d)})`;
}

export interface Summary {
  recall: { found: number; total: number; typeCorrect: number };
  recallBySpecial: Record<string, { found: number; total: number }>;
  recallWithSpecial: { found: number; total: number };
  recallWithoutSpecial: { found: number; total: number };
  recallByType: Record<string, { found: number; total: number }>;
  groundedness: { grounded: number; returned: number };
  clean: { documents: number; flags: number; flaggedDocuments: number };
  outOfScope: Record<string, number>;
}

export function summarise(scores: DocScore[]): Summary {
  const inScope = scores.flatMap((s) => s.planted).filter((p) => p.inScope);
  const bump = (m: Record<string, { found: number; total: number }>, k: string, found: boolean) => {
    (m[k] ??= { found: 0, total: 0 }).total++;
    if (found) m[k].found++;
  };
  const recallBySpecial: Summary["recallBySpecial"] = {};
  const recallByType: Summary["recallByType"] = {};
  const withS = { found: 0, total: 0 };
  const withoutS = { found: 0, total: 0 };
  for (const name of Object.keys(SPECIAL_CLASSES)) recallBySpecial[name] = { found: 0, total: 0 };
  for (const p of inScope) {
    bump(recallByType, p.goldType, p.found);
    const bucket = p.specials.length ? withS : withoutS;
    bucket.total++;
    if (p.found) bucket.found++;
    for (const s of p.specials) bump(recallBySpecial, s, p.found);
  }
  const allFlags = scores.flatMap((s) => s.flags);
  const grounded = allFlags.filter((f) => f.verbatim).length;
  const returned = allFlags.length + scores.reduce((n, s) => n + s.droppedFlags, 0);
  // A dropped flag counts as grounded only if its quote was verbatim (dropped for another reason).
  const droppedGrounded = scores.reduce((n, s) => n + (s.droppedFlags - s.droppedUngrounded), 0);
  const clean = scores.filter((s) => s.benign);
  const outOfScope: Record<string, number> = {};
  for (const p of scores.flatMap((s) => s.planted)) if (!p.inScope) outOfScope[p.goldType] = (outOfScope[p.goldType] ?? 0) + 1;
  return {
    recall: { found: inScope.filter((p) => p.found).length, total: inScope.length, typeCorrect: inScope.filter((p) => p.typeCorrect).length },
    recallBySpecial,
    recallWithSpecial: withS,
    recallWithoutSpecial: withoutS,
    recallByType,
    groundedness: { grounded: grounded + droppedGrounded, returned },
    clean: { documents: clean.length, flags: clean.reduce((n, s) => n + s.flags.length, 0), flaggedDocuments: clean.filter((s) => s.flags.length > 0).length },
    outOfScope,
  };
}

