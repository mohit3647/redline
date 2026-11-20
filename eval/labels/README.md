# Hand-labelling ten flags

A page for labelling ten flags from the newest eval run by hand. The labels are the
owner's. Nothing in this folder labels a flag or suggests a label.

## Which run

`eval-runs/2026-11-19T20-02-06Z.json`, the newest record when `flags.json` was built.

## How the ten were picked

Only flags the reader would be shown: a flag whose quoted sentence is not in its document
character for character was left out. All 25 flags in the run passed that check.

Then, in this order:

1. Every flag that matched no planted clause, including flags on documents that should come
   back clean. The run record states this for each flag (`matchedPlanted`).
2. Every flag that matched a planted clause but named a different clause type
   (`typeCorrect: false`).
3. Flags from the most severe band, `critical`, from as many different documents as possible,
   until there were ten. The next band down (`serious`, then `minor`) would have been used if
   `critical` ran out.

If groups 1 and 2 together held more than ten, ten would have been taken from as many
documents as possible. `flags.json` is sorted by document and numbered 1 to 10. It does not
record the group a flag came from or whether it matched a planted clause. The quoted sentence
is copied from the run record and the paragraph from the gold-set document, never retyped.

## The rule

**PASS** if the quoted sentence really is the kind of clause the flag names and really costs
the reader something. Otherwise **FAIL**.

The page shows PRD.md sections 4 (what good looks like) and 5 (which clauses are flagged),
copied word for word, in a panel at the top.

## Opening the page

```
pnpm label        # or: npm run label
```

It prints an address such as `http://127.0.0.1:4317/`. Port 4317 is used, or the next free
port. Open that address in a browser. The server listens on 127.0.0.1 only, uses only Node's
built-in modules, and writes your labels to `labels.json` in this folder on every change. The
page shows what `labels.json` already holds, so you can close it and carry on later.

A changed label keeps the old one in `labels.json` under `history`, with the time it was
replaced, and counts as a change of mind. The page also keeps a copy in the browser. If the
server stops, the page says so and offers a button that copies your labels to the clipboard.
