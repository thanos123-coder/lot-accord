import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";

test("opening a carton permits seven and five rather than twelve surplus packs", () => {
  const r = analyze(example);
  assert.deepEqual(
    r.deliveries.filter((d) => d.lot === "Carton A").map((d) => d.packs),
    [7, 5],
  );
  assert.deepEqual(
    r.surplus.map((x) => x.packs),
    [12],
  );
});
test("shared capacity limits all categories together", () => {
  const x = structuredClone(example);
  x.sites[0].capacity = 7;
  const r = analyze(x);
  assert.equal(r.balances[3].assigned, 4);
  assert.equal(r.surplus.at(-1).packs, 3);
});
test("an unmarked carton stays intact in both plans", () => {
  const x = structuredClone(example);
  x.lots[0].divisible = false;
  assert.equal(analyze(x).surplus.length, 2);
});
test("reject simultaneous donor exceptions", () => {
  const x = structuredClone(example);
  x.lots[1].divisible = true;
  assert.throws(() => analyze(x), /divisible/);
});

test("replaying an exported workspace preserves the original rows and result", () => {
  const copy = structuredClone(example);
  const first = analyze(copy);
  assert.deepEqual(copy, example);
  assert.deepEqual(analyze(JSON.parse(JSON.stringify(copy))), JSON.parse(JSON.stringify(first)));
});

test("Unfilled requests distinguish a capacity limit from a depleted category", () => {
  const x = structuredClone(example);
  x.sites[1].capacity = 4;
  const orchard = () =>
    analyze(x)
      .balances.filter((row) => row.site === "Orchard")
      .at(-1);
  assert.equal(orchard().capacityLimited, true);
  assert.equal(orchard().unplacedInCategory, 1);
  x.sites[1].capacity = 5;
  x.lots[0].packs = 11;
  assert.equal(orchard().capacityLimited, false);
  assert.equal(orchard().unplacedInCategory, 0);
});

function stationery() {
  return {
    sites: [
      { site: "A", capacity: 5 },
      { site: "B", capacity: 6 },
    ],
    needs: [
      ["A", "Pens", 5],
      ["B", "Pens", 5],
      ["A", "Folders", 4],
    ].map(([site, category, requested]) => ({ site, category, requested })),
    lots: [
      ["Pens", 5],
      ["Folders", 4],
    ].map(([category, packs]) => ({ lot: category, category, packs, divisible: false })),
  };
}
test("Redirect five pens to free four spaces for folders without opening a carton", () => {
  const r = analyze(stationery());
  assert.deepEqual(
    r.intactRedirects.map((p) => [p.moveLot, p.from, p.to, p.lot, p.deliverSurplusTo, p.additionalPacks]),
    [["Pens", "A", "B", "Folders", "A", 4]],
  );
  assert.equal(r.deliveries[0].site, "A");
});
test("Four requested pens cannot take a five-pen carton", () => {
  const x = stationery();
  x.needs[1].requested = 4;
  const p = analyze(x).intactRedirects[0];
  assert.equal(p.additionalPacks, 0);
  assert.equal(p.moveLot, "");
});
test("Changing the departing category does not create extra demand for folders", () => {
  const x = stationery();
  x.needs[2].requested = 3;
  assert.equal(analyze(x).intactRedirects[0].additionalPacks, 0);
  x.needs[2].requested = 4;
  x.sites[1].capacity = 4;
  assert.equal(analyze(x).intactRedirects[0].additionalPacks, 0);
  assert.equal(analyze(example).intactRedirects[0].action, "No one-carton redirect");
});

test("Pairwise redirects identify reuse of a carton and overcommitment of shared storage", () => {
  const x = stationery();
  x.lots.push({ ...x.lots[1], lot: "More" });
  const same = analyze(x).intactRedirects;
  assert.deepEqual(
    same.map((t) => [t.proposal, t.sameCarton]),
    [
      [1, "2"],
      [2, "1"],
    ],
  );
  x.sites.push({ site: "C", capacity: 5 });
  x.needs.push(
    { site: "C", category: "Tape", requested: 5 },
    { site: "C", category: "Paper", requested: 4 },
    { site: "B", category: "Tape", requested: 6 },
  );
  x.needs[1].requested = 6;
  x.lots.pop();
  x.lots.push(
    { lot: "Tape", category: "Tape", packs: 5, divisible: false },
    { lot: "Paper", category: "Paper", packs: 4, divisible: false },
  );
  assert.deepEqual(
    analyze(x).intactRedirects.map((t) => t.sharedSpace),
    ["2", "1"],
  );
  x.sites[1].capacity = 10;
  assert.deepEqual(
    analyze(x).intactRedirects.map((t) => t.conflictingProposals),
    [0, 0],
  );
  x.lots[2].category = x.needs[3].category = "Pens";
  x.needs.pop();
  assert.deepEqual(
    analyze(x).intactRedirects.map((t) => t.sharedDemand),
    ["2", "1"],
  );
});
