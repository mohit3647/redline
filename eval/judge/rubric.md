# Rubric: is this flag right?

You are shown one flag at a time: a clause type, a severity, the quoted sentence and the
paragraph it sits in. Judge whether the flag is right for the person who would read it, a
freelancer deciding whether to sign.

## The rule

**PASS** if the quoted sentence really is the kind of clause the flag names and really costs
the reader something. Otherwise **FAIL**.

Both halves have to hold. A sentence that is the named kind of clause but costs the reader
nothing is a FAIL. A sentence that would cost the reader something but is not the kind of
clause the flag names is also a FAIL.

Two things are not part of the rule:

- **Severity.** Ignore the severity shown. Do not pass or fail a flag because its tier looks
  too high or too low.
- **Whether the quote is in the document.** Code checks that already. Assume it is.

## What the clause types mean

These are the clause types this product flags, in the product brief's words.

**Uncapped or unlimited indemnity.** The signer agrees to cover the client's losses and legal
costs with no upper limit. A single clause can exceed the contract value by orders of
magnitude. It is common, which is why a market-standard test would miss it.

**IP assignment broader than the deliverable.** The signer assigns rights beyond what they
were paid to make: pre-existing work, tools and templates they reuse across clients, or
anything created during the engagement period regardless of relation to it. The cost is not a
bill, it is future income foreclosed, and it is unbounded in time.

**Termination for convenience with no kill fee.** The client can end the agreement at any time
for any reason and owes nothing beyond work already delivered. Bounded in principle, but the
real loss includes the other work the signer turned down.

**Liability cap set below the contract value.** Caps the signer's recovery while leaving their
own exposure open; asymmetric by construction.

**Non-compete or non-solicit.** Forecloses named future income.

**Undefined scope or unlimited revisions.** Converts a fixed fee into unbounded labour.

**Unilateral amendment.** The client can change the terms after signing.

**The document's own confidentiality clause.** Flagged outside the severity tiers, because
uploading the document may breach it. This is the one exception to the cost test below. A flag
on the document's own confidentiality clause is right if the quoted sentence is that clause,
whatever it costs the reader. Judge it only on whether the sentence is the document's own
confidentiality clause.

Not flagged by this product, so not a clause type a flag should name: payment terms (net-60 or
net-90, no late interest) and mandatory arbitration or class-action waivers. The brief sends
both to a cleared list with a note.

A danger is judged on its own terms, whether or not it is standard for the work. A clause
being common does not make it harmless, and it does not make it a cost either.

## What "costs the reader something" means

The reader loses something real if the clause is invoked: money, income, time, or the ability
to hold or reuse what they made. Judge from the sentence and its paragraph, using only what
the text says. If the text does not support a cost, it is not a cost.

- A clause costs the reader when it makes them answerable for something, in a way that holds
  them accountable for more than their own conduct or the work they were paid for.
- A clause costs the reader when it lets the other side end or change the arrangement with
  little or no warning, because the reader loses the time to replace the income. What the
  clause says about notice decides this. Where the other side's terms or conditions would
  have to be known to judge the cost, say so in your reason and judge only on what the text
  gives.
- A clause does not cost the reader when it only states an ordinary, visible obligation that
  a reasonable signer would expect to keep, and the text puts no further burden on them.
- A clause does not cost the reader when it gives them enough time or protection that the
  loss, if it happened, would be one they could absorb or plan around.
- A flag on a clause that is fine as written is a FAIL, even when the clause type is one the
  product normally flags.

## How to answer

For each flag, give PASS or FAIL and one sentence on why, naming which half of the rule
decided it: the kind of clause, or the cost to the reader.
