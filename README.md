# Lot Accord

Plan how charities could share indivisible lots of donated supplies without exceeding their stated storage limits.

You coordinate donated stationery across partner charities. One carton of 12 packs cannot fit at sites requesting seven and five packs. If the donor allows it to be opened, both requests could be met without adding storage.

## Try moving one unopened carton

Added one-carton redirects that fit both residual storage and demand without splitting the surplus lot. With five pens at A and room and demand for five at B, move the pens to B so A can take four folders. If B needs only four pens the move fails.

Added pairwise warnings when redirects reuse a carton, exceed shared storage or exceed a category request.

![Lot Accord offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `intactRedirects` in Results. Read moveLot, from and to before sending the surplus to deliverSurplusTo. Each row is an independent change to the intact plan.

Use the proposal numbers in sameCarton, sharedSpace and sharedDemand to identify incompatible rows of intactRedirects. Each pair is listed under its first conflict.

Evaluate each proposal on its own. Two proposals may use the same free space or the same carton. These checks compare pairs against the intact plan. Three or more redirects can exhaust space or demand even when every pair fits.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**Orchard loses one storage space** — Orchard can store only four packs. Splitting Carton A sends seven packs to Harbor and four to Orchard, leaving one pack unplaced.

Choose **Compare examples** to load the second case and inspect `surplus`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Compare unmet requests with free space and unplaced packs in the same category. A full site needs more room before it can accept another delivery.

## Input reference

- **`sites`** · Each site code has capacity in whole standard packs across all categories.
  
  Headers — `site`, `capacity`
- **`needs`** · Each site and category pair appears once with requested whole packs.
  
  Headers — `site`, `category`, `requested`
- **`lots`** · Give each lot a unique code, category, positive whole packs and a divisible boolean. At most one lot may be marked for the comparison.
  
  Headers — `lot`, `category`, `packs`, `divisible`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `deliveries` · 4 sample rows
- `balances` · 6 sample rows
- `surplus` · 1 sample rows
- `storage` · 4 sample rows
- `intactRedirects` · 1 sample rows

First row of `intactRedirects` from the included example

```json
{
  "proposal": 1,
  "lot": "Carton A",
  "category": "Stationery",
  "packs": 12,
  "action": "No one-carton redirect",
  "moveLot": "",
  "movePacks": "",
  "from": "",
  "to": "",
  "deliverSurplusTo": "",
  "additionalPacks": 0,
  "conflictingProposals": 0,
  "sameCarton": "",
  "sharedSpace": "",
  "sharedDemand": ""
}
```

Review deliveries for proposed lot shares, balances for unmet requests and free room, and surplus for packs held back. Try marking a different lot before requesting donor consent.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv intactRedirects
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace sites=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `lot-accord --demo`. Remove it with `npm uninstall --global lot-accord`.

## Method and limits

First fit intact lots in descending size, retaining input order for ties. Choose the site with the smallest remaining compatible room that can accept the lot. Room is the lesser of unmet category demand and unused total capacity. Replay intact lots except the marked one, then divide that lot into the remaining eligible spaces, largest space first. Break site ties in row order.

A standard pack must occupy comparable space across categories. The greedy plan can miss a stronger combination. Delivery arrangements require separate confirmation.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
