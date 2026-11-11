# Eval

`npm run eval` runs every document in `gold-set/corpus/manifest.json` through
`analyse(text, [], model)`, the call `scripts/smoke.ts` makes, with the OpenRouter model from
`.env.local`. It changes no app code, prompt or model setting. Without a key and model name it
exits instead of using the stub, because a stub run measures nothing. Each run is saved to
`eval-runs/<start time>.txt` and `.json`; the JSON lists every flag with its document, clause
type, severity, quoted sentence and whether it matched a planted clause.

`gold-set/` is a verbatim copy of `tests/corpus` and `tests/fixtures` from
`ankitvirmani/redline`. Never retype a sentence in it: the curly quotes, ligatures and
non-breaking spaces are deliberate. `gold-set/corpus/README.md` describes the set.
`tests/eval-gold-set.test.ts` checks, with no network, that every planted sentence occurs
exactly once in its document.

## Clause type mapping

| Gold-set type | Planted | This product's type | In scope |
|---|---|---|---|
| `indemnification` | 6 | `uncapped-indemnity` | yes |
| `limitation-of-liability` | 4 | `liability-cap-below-value` | yes |
| `non-compete` | 4 | `non-compete` | yes |
| `unilateral-modification` | 6 | `unilateral-amendment` | yes |
| `arbitration-and-class-action-waiver` | 5 | none: cleared list only | no |
| `fee-escalators-and-late-fees` | 9 | none: payment terms are cleared list only | no |
| `auto-renewal` | 6 | none: not in PRD §5 | no |

Recall is over the 20 in-scope planted clauses. The 20 out-of-scope ones are listed in every
run and never count as misses. The product's `ip-assignment-overbroad`,
`termination-for-convenience` and `undefined-scope` flags have no gold-set type, so a flag of
those types never counts as naming the right type.

## How a number is computed

- **Found:** some flag's quote shares at least one character position in the document with the
  planted sentence. **Right type:** that flag's type maps (table above) to the planted type.
- **Groundedness:** flags in the result that are verbatim substrings, plus dropped flags whose
  quote was verbatim, over all flags returned, including those dropped.
  Flags the pipeline moved to the cleared list are not counted.
- **Clean documents:** all flags, confidentiality flags included, on the three benign documents.
- **Failed call:** `analyse` throws, returns a malformed payload, or returns nothing that
  matches the document. That document is left out of every denominator and the run prints how
  many. It is never a miss.

## Limits

A model wrote the gold set, so these numbers are an upper bound, never a promise to a reader.
The documents are consumer and employment paperwork, not freelance agreements. Several types
have 4 planted instances, so one clause moves the rate by 25 points. Recall is one run of one
model call per document; run to run variation is not measured.

## Decisions made without asking

- **No second eval built.** The repo has no `eval` script and no `eval-runs/`. Two tickets
  mention evals: `.scratch/flush-skill/issues/02` (the `flush` skill, not this product) and
  `.scratch/pre-build-validation/issues/03` (a lawyer-labelled benchmark that is unbuilt, has no
  runner, and needs a human). Neither measures this pipeline, so this suite is built. It does
  not replace ticket 03.
- **Branched from `main`.** `main` lacks four commits on `fix-critical-findings` (model retry,
  refusal wording, cleared-list scope, sign-in on model routes). The eval measures `main`'s
  pipeline, and `smoke` there does not retry, so a transient provider failure becomes a
  left-out document.
- **Matching by character overlap**, not by string equality, so a flag that quotes half the
  planted sentence still counts as found.
- **`indemnification` maps to `uncapped-indemnity` in full.** A planted indemnity that is
  capped would be cleared by the product, not flagged. The gold set marks all six as risks.
- **Groundedness includes dropped flags,** since the pipeline's own check removes ungrounded
  quotes before they reach the flag list and a rate over survivors would always be 100%.
- **The first run's record is committed** because it holds no private text.
