# Lot Accord

Community operations · Product report · Version 0.2.0 · 15 December 2026

**Plan how charities could share indivisible lots of donated supplies without exceeding their stated storage limits.**

## Who would open it

You coordinate donated stationery across partner charities. One carton of 12 packs cannot fit at sites requesting seven and five packs. If the donor allows it to be opened, both requests could be met without adding storage.

## Try moving one unopened carton

A sealed carton can remain unplaced even though another site could accept a carton already allocated elsewhere. Lot Accord compares an intact plan with a donor-approved split, but neither result tells the coordinator when a single change of destination would avoid opening anything.

Added one-carton redirects that fit both residual storage and demand without splitting the surplus lot.

Select `intactRedirects` in **Results**. Read moveLot, from and to before sending the surplus to deliverSurplusTo. Each row is an independent change to the intact plan.

**Worked example** — With five pens at A and room and demand for five at B, move the pens to B so A can take four folders. If B needs only four pens the move fails.

## Research and comparison

* [KETCH · In-kind donation guidelines](https://ketch.org/in-kind-donation-guidelines) — The organization checks both current program needs and available storage when considering an offer. Free shelving alone does not establish that a site can use another carton.

* [Google OR-Tools · Multiple knapsacks](https://developers.google.com/optimization/pack/multiple_knapsack) — The model assigns an item to at most one bin and enforces a capacity per bin. A charity allocation adds a second ceiling for each category requested at each destination.

A multiple-knapsack solver could rebuild the entire shipment plan. An organizer who has already discussed provisional deliveries may prefer to move only one existing carton. That narrower search can explain the change without disturbing every partner.

## Design and verification for version 0.2

For each surplus intact lot show a possible redirect of one previously assigned carton, identifying its new site, the site that could then take the surplus, and the extra packs placed. Clearly mark when no one-move solution exists.

Start from the intact plan. For each assigned lot find another site able to accept it with the remaining demand and space. At its original destination restore the vacated storage but restore category demand only for the departing carton’s category. Test each surplus carton against these revised limits. Cache possible destinations per assigned lot to avoid scanning every site for every pair.

**Check this case** — Site A has five spaces and asks for five pens and four folders. Site B has six spaces and asks for five pens. If the five-pen carton goes to A first, send it to B and place four folders at A. If B asks for only four pens the redirect must disappear.

Each suggestion stands alone against the intact baseline. Combining them could reuse a carton or exceed storage. Transport costs and site consent remain open.

**Implementation limits** — Evaluate each proposal on its own. Two proposals may use the same free space or the same carton.

## Follow-up review

Added pairwise warnings when redirects reuse a carton, exceed shared storage or exceed a category request.

Use the proposal numbers in sameCarton, sharedSpace and sharedDemand to identify incompatible rows of intactRedirects. Each pair is listed under its first conflict.

**Regression case** — Two five-pack cartons sent to a site with six spaces conflict. Ten spaces remove that conflict unless the cartons exceed demand for one category.

These checks compare pairs against the intact plan. Three or more redirects can exhaust space or demand even when every pair fits.

## Alternate example · Orchard loses one storage space

Orchard can store only four packs. Splitting Carton A sends seven packs to Harbor and four to Orchard, leaving one pack unplaced.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `surplus` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Compare unmet requests with free space and unplaced packs in the same category. A full site needs more room before it can accept another delivery.

## Why build a separate tool

Fit lots to site-by-category requests and shared storage ceilings, show surplus and compare the outcome if a donor permits one oversized lot to be split.

Try that task with [fiforms/reliefinventory](https://github.com/fiforms/reliefinventory) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`donation inventory matching stars:>=1000`](https://github.com/search?type=repositories&q=donation+inventory+matching+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`donation inventory matching in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=donation+inventory+matching+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`sites`** — Each site code has capacity in whole standard packs across all categories.

* **`needs`** — Each site and category pair appears once with requested whole packs.

* **`lots`** — Give each lot a unique code, category, positive whole packs and a divisible boolean. At most one lot may be marked for the comparison.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

First fit intact lots in descending size, retaining input order for ties. Choose the site with the smallest remaining compatible room that can accept the lot. Room is the lesser of unmet category demand and unused total capacity. Replay intact lots except the marked one, then divide that lot into the remaining eligible spaces, largest space first. Break site ties in row order.

## What to do with the result

Review deliveries for proposed lot shares, balances for unmet requests and free room, and surplus for packs held back. Try marking a different lot before requesting donor consent.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`sites`** — `site` (string), `capacity` (number)

* **`needs`** — `site` (string), `category` (string), `requested` (number)

* **`lots`** — `lot` (string), `category` (string), `packs` (number), `divisible` (boolean)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`deliveries`** · 4 → 4 rows. `scenario`, `lot`, `category`, `site`, `packs`.

* **`balances`** · 6 → 6 rows. `scenario`, `site`, `category`, `requested`, `assigned`, `unmet`, `siteFree`, `capacityLimited`, `unplacedInCategory`.

* **`surplus`** · 1 → 2 rows. `scenario`, `lot`, `category`, `packs`.

* **`storage`** · 4 → 4 rows. `scenario`, `site`, `capacity`, `free`.

* **`intactRedirects`** · 1 → 1 rows. `proposal`, `lot`, `category`, `packs`, `action`, `moveLot`, `movePacks`, `from`, `to`, `deliverSurplusTo`, `additionalPacks`, `conflictingProposals`, `sameCarton`, `sharedSpace`, `sharedDemand`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

A standard pack must occupy comparable space across categories. The greedy plan can miss a stronger combination. Delivery arrangements require separate confirmation.

## Acceptance cases

The 12-pack example moves from zero to 12 assigned packs. A site with four free spaces never receives five, even if its category request is ten.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Opening a carton permits seven and five rather than twelve surplus packs
* Shared capacity limits all categories together
* An unmarked carton stays intact in both plans
* Reject simultaneous donor exceptions
* Replaying an exported workspace preserves the original rows and result
* Unfilled requests distinguish a capacity limit from a depleted category
* Redirect five pens to free four spaces for folders without opening a carton
* Four requested pens cannot take a five-pen carton
* Changing the departing category does not create extra demand for folders
* Pairwise redirects identify reuse of a carton and overcommitment of shared storage

## Pilot before broader release

Replay one donation intake and compare unplaced packs and sites requiring follow-up with the original allocation.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
