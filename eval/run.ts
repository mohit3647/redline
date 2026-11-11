import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { analyse } from "../src/lib/analyse";
import { createOpenRouterModel } from "../src/lib/model/openrouter";
import { GOLD_TYPES, IN_SCOPE, OUT_OF_SCOPE, loadGoldSet, rate, scoreDocument, summarise } from "./lib";
import type { DocScore } from "./lib";

const envFile = join(process.cwd(), ".env.local");
if (existsSync(envFile)) process.loadEnvFile(envFile);

async function main() {
  if (!process.env.OPENROUTER_API_KEY?.trim() || !process.env.OPENROUTER_MODEL?.trim()) {
    console.error("eval needs OPENROUTER_API_KEY and OPENROUTER_MODEL in .env.local. It never falls back to the stub: a stub run measures nothing.");
    process.exit(1);
  }
  const started = new Date();
  const stamp = started.toISOString().replace(/\.\d+Z$/, "Z").replace(/:/g, "-");
  const docs = loadGoldSet(join(process.cwd(), "eval", "gold-set", "corpus"));
  const model = createOpenRouterModel();

  const scores: DocScore[] = [];
  const failed: Array<{ document: string; reason: string }> = [];
  const lines: string[] = [];
  const out = (s = "") => {
    console.log(s);
    lines.push(s);
  };

  out(`Redline eval run ${started.toISOString()}`);
  out(`Model: ${process.env.OPENROUTER_MODEL!.trim()}  Documents: ${docs.length}`);
  out("A model wrote this gold set. Every number below is an upper bound, not a promise to a reader.");
  out();

  for (const doc of docs) {
    // Same call as scripts/smoke.ts: analyse(text, no red lines, the OpenRouter model).
    const droppedLog: string[] = [];
    try {
      const analysis = await analyse(doc.text, [], model, undefined, { logger: (_m, d) => droppedLog.push(`${d.kind}/${d.reason}`) });
      const payloadFailure = analysis.dropped.find((d) => d.kind === "payload");
      if (payloadFailure) throw new Error(`model output unusable: ${payloadFailure.detail}`);
      if (analysis.flags.length === 0 && analysis.cleared.length === 0 && analysis.dropped.length > 0) {
        throw new Error("model output held nothing that matched the document");
      }
      const score = scoreDocument(doc, analysis.flags, analysis.dropped);
      scores.push(score);
      const found = score.planted.filter((p) => p.inScope && p.found).length;
      const inScope = score.planted.filter((p) => p.inScope).length;
      out(`${doc.id}: ${score.flags.length} flags, in-scope planted found ${found}/${inScope}${doc.benign ? " (benign)" : ""}${droppedLog.length ? `, dropped ${droppedLog.length}` : ""}`);
    } catch (e) {
      const reason = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
      failed.push({ document: doc.id, reason });
      out(`${doc.id}: MODEL CALL FAILED, left out of every denominator (${reason})`);
    }
  }

  const s = summarise(scores);
  out();
  out(`Documents scored: ${scores.length}/${docs.length}. Left out because the model call failed: ${failed.length}.`);
  out();
  out("RECALL (planted clauses of the types this product flags)");
  out(`  found:          ${rate(s.recall.found, s.recall.total)}`);
  out(`  named the right type, of those found: ${rate(s.recall.typeCorrect, s.recall.found)}`);
  for (const [t, v] of Object.entries(s.recallByType)) out(`  ${t}: ${rate(v.found, v.total)}`);
  out("  split by what the planted sentence carries:");
  out(`    with at least one special character: ${rate(s.recallWithSpecial.found, s.recallWithSpecial.total)}`);
  out(`    with none:                           ${rate(s.recallWithoutSpecial.found, s.recallWithoutSpecial.total)}`);
  for (const [name, v] of Object.entries(s.recallBySpecial)) out(`    ${name}: ${rate(v.found, v.total)}`);
  out();
  out("OUT OF SCOPE (never counted as misses)");
  for (const t of GOLD_TYPES) if (!(t in IN_SCOPE)) out(`  ${t}: ${s.outOfScope[t] ?? 0} planted in scored documents. ${OUT_OF_SCOPE[t]}`);
  out();
  out("GROUNDEDNESS (returned flags whose quote is in the document character for character)");
  out(`  ${rate(s.groundedness.grounded, s.groundedness.returned)}`);
  out();
  out("CLEAN DOCUMENTS (flags returned on documents that should come back clean)");
  out(`  ${s.clean.flags} flags across ${s.clean.documents} clean documents; ${s.clean.flaggedDocuments}/${s.clean.documents} had at least one flag`);
  for (const sc of scores.filter((x) => x.benign)) {
    out(`  ${sc.document}: ${sc.flags.length} flag(s)${sc.flags.length ? ": " + sc.flags.map((f) => `${f.clauseType}[${f.severity ?? "none"}]`).join(", ") : ""}`);
  }
  const unmatched = scores.flatMap((x) => x.flags).filter((f) => !f.matchedPlanted).length;
  out();
  out(`Flags that overlapped no planted clause (all documents): ${unmatched}`);

  const dir = join(process.cwd(), "eval-runs");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${stamp}.txt`), lines.join("\n") + "\n");
  writeFileSync(
    join(dir, `${stamp}.json`),
    JSON.stringify(
      {
        startedAt: started.toISOString(),
        model: process.env.OPENROUTER_MODEL!.trim(),
        documentsTotal: docs.length,
        documentsScored: scores.length,
        failed,
        summary: s,
        flags: scores.flatMap((x) => x.flags),
        planted: scores.flatMap((x) => x.planted),
      },
      null,
      2,
    ) + "\n",
  );
  out();
  out(`Saved eval-runs/${stamp}.txt and .json`);
}

main().catch((e) => {
  console.error(`eval failed: ${e instanceof Error ? `${e.name}: ${e.message}` : e}`);
  process.exit(1);
});
