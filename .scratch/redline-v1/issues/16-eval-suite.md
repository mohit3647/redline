# 16 — Eval suite on the instructor's gold set

Status: done
Blocked by: 04, 05

**What to build:** `npm run eval` runs every document in the gold set's `manifest.json`
through the same pipeline `npm run smoke` uses, with the OpenRouter settings in
`.env.local`, and reports recall, groundedness and the flags returned on clean documents.
No app code, prompt or model setting changes.

The gold set is nine documents (seven written for the instructor's suite, two fixtures),
forty planted clauses across seven types. It was written by a model and is not freelance
work, so every figure is an upper bound (PRD "How we measure it"). This is not the
30-document lawyer-labelled benchmark in `.scratch/pre-build-validation/issues/03`, which
stays open.

- [x] Gold set copied, not retyped, to `eval/gold-set/corpus` and `eval/gold-set/fixtures`
- [x] Gold-set types mapped onto this product's clause types; the mapping and the out-of-scope types are written in `eval/README.md`
- [x] A planted clause counts as found when a flag's quote overlaps it; type correctness reported separately
- [x] A document whose model call fails is left out of every denominator, and the run says how many
- [x] Recall split by curly quote or apostrophe, non-breaking space, fi or fl ligature, em dash, two spaces
- [x] Every rate printed as count/count and as a percentage; each run saved to `eval-runs/` as `.txt` and `.json`, with every flag
- [x] A no-network test in the normal suite checks every gold-set sentence appears exactly once in its document
