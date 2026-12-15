function ok(test, message) {
  if (!test) throw new Error(message);
}
function label(value, field) {
  ok(
    typeof value === "string" &&
      value.trim() === value &&
      value.length > 0 &&
      value.length <= 120 &&
      !/[|\u0000-\u001f]/.test(value),
    field + " must be a nonblank label of at most 120 characters, without edge spaces or pipes",
  );
}
function whole(value, field, min = 0, max = 1000000) {
  ok(
    Number.isSafeInteger(value) && value >= min && value <= max,
    field + " must be a whole number between " + min + " and " + max,
  );
}
function rows(data, table, fields, max, min = 0) {
  ok(
    Array.isArray(data) && data.length >= min && data.length <= max,
    table + " requires " + min + " to " + max + " rows",
  );
  let seen = new Set();
  for (const line of data) {
    for (const name of fields) label(line[name], table + "." + name);
    const id = fields.map((f) => line[f]).join("|");
    ok(!seen.has(id), "Duplicate " + table + " key " + id);
    seen.add(id);
  }
}
function bool(value, field) {
  ok(typeof value === "boolean", field + " must be true or false");
}

export const example = {
  sites: [
    { site: "Harbor", capacity: 10 },
    { site: "Orchard", capacity: 5 },
  ],
  needs: [
    { site: "Harbor", category: "Stationery", requested: 7 },
    { site: "Orchard", category: "Stationery", requested: 5 },
    { site: "Harbor", category: "Bags", requested: 3 },
  ],
  lots: [
    { lot: "Carton A", category: "Stationery", packs: 12, divisible: true },
    { lot: "Carton B", category: "Bags", packs: 3, divisible: false },
  ],
};
export function analyze({ sites, needs, lots }) {
  rows(sites, "sites", ["site"], 300, 1);
  rows(needs, "needs", ["site", "category"], 3000);
  rows(lots, "lots", ["lot"], 1000, 1);
  const known = new Set();
  for (const s of sites) {
    whole(s.capacity, "capacity");
    known.add(s.site);
  }
  for (const n of needs) {
    whole(n.requested, "requested");
    ok(known.has(n.site), "Unknown site " + n.site);
  }
  for (const l of lots) {
    label(l.category, "category");
    whole(l.packs, "packs", 1);
    bool(l.divisible, "divisible");
  }
  ok(lots.filter((l) => l.divisible).length <= 1, "Select at most one divisible lot");
  const deliveries = [],
    balances = [],
    surplus = [],
    storage = [],
    intactRedirects = [];
  for (const split of [false, true]) {
    const scenario = split ? "Allow selected split" : "Intact";
    const sitesLeft = sites.map((s) => ({ ...s, free: s.capacity, remaining: new Map() }));
    const bySite = new Map(sitesLeft.map((s) => [s.site, s]));
    for (const n of needs) bySite.get(n.site).remaining.set(n.category, n.requested);
    const ordered = [...lots].sort(
      (a, b) => (split ? Number(a.divisible) - Number(b.divisible) : 0) || b.packs - a.packs,
    );
    for (const l of ordered) {
      const canSplit = split && l.divisible;
      let left = l.packs;
      const options = sitesLeft
        .map((s) => ({ s, space: Math.min(s.free, s.remaining.get(l.category) || 0) }))
        .filter((o) => o.space > 0 && (canSplit || o.space >= left))
        .sort((a, b) => (canSplit ? b.space - a.space : a.space - b.space));
      for (const { s, space } of options) {
        const packs = Math.min(space, left);
        deliveries.push({ scenario, lot: l.lot, category: l.category, site: s.site, packs });
        left -= packs;
        s.free -= packs;
        s.remaining.set(l.category, s.remaining.get(l.category) - packs);
        if (!left) break;
      }
      if (left) surplus.push({ scenario, lot: l.lot, category: l.category, packs: left });
    }
    if (!split) {
      // A feasible destination for a moved carton is independent of which
      // surplus carton replaces it. Check the original site separately.
      const transfers = [];
      for (const d of deliveries) {
        const from = bySite.get(d.site);
        const to = sitesLeft.find(
          (s) => s !== from && s.free >= d.packs && (s.remaining.get(d.category) ?? 0) >= d.packs,
        );
        if (to) transfers.push({ d, from, to });
      }
      const proposals = [];
      for (const lot of surplus) {
        const move = transfers.find(({ d, from }) => {
          const room = from.free + d.packs;
          const demand =
            (from.remaining.get(lot.category) ?? 0) + (lot.category === d.category ? d.packs : 0);
          return Math.min(room, demand) >= lot.packs;
        });
        const proposal = intactRedirects.length + 1;
        const row = {
          proposal,
          lot: lot.lot,
          category: lot.category,
          packs: lot.packs,
          action: move ? "Redirect then deliver" : "No one-carton redirect",
          moveLot: move?.d.lot ?? "",
          movePacks: move?.d.packs ?? "",
          from: move?.from.site ?? "",
          to: move?.to.site ?? "",
          deliverSurplusTo: move?.from.site ?? "",
          additionalPacks: move ? lot.packs : 0,
          conflictingProposals: 0,
          sameCarton: "",
          sharedSpace: "",
          sharedDemand: "",
        };
        intactRedirects.push(row);
        if (!move) continue;
        const { from, to, d } = move;
        // Only positive net use can create a new pairwise shortfall. Subtract
        // the departing lot before counting replacement demand at its origin.
        const space = [
          [to, d.packs],
          [from, lot.packs - d.packs],
        ];
        const demand = [
          [to, d.category, d.packs],
          [from, lot.category, lot.packs - (d.category === lot.category ? d.packs : 0)],
        ];
        proposals.push({ row, space, demand });
      }
      // Reference short proposal numbers, never repeat a long carton label
      // for each of the potentially quadratic number of conflicting pairs.
      for (const p of proposals) {
        const reasons = { sameCarton: [], sharedSpace: [], sharedDemand: [] };
        for (const q of proposals) {
          if (p === q) continue;
          let reason;
          if (p.row.moveLot === q.row.moveLot) reason = "sameCarton";
          else if (p.space.some(([site, n]) => q.space.some(([s, m]) => site === s && n + m > site.free)))
            reason = "sharedSpace";
          else if (
            p.demand.some(([site, c, n]) =>
              q.demand.some(([s, k, m]) => site === s && c === k && n + m > (s.remaining.get(c) ?? 0)),
            )
          )
            reason = "sharedDemand";
          if (reason) {
            reasons[reason].push(q.row.proposal);
            p.row.conflictingProposals++;
          }
        }
        for (const [field, ids] of Object.entries(reasons)) p.row[field] = ids.join("|");
      }
    }
    for (const s of sitesLeft) storage.push({ scenario, site: s.site, capacity: s.capacity, free: s.free });
    const leftByCategory = new Map();
    for (const row of surplus)
      if (row.scenario === scenario)
        leftByCategory.set(row.category, (leftByCategory.get(row.category) ?? 0) + row.packs);
    for (const n of needs) {
      const s = bySite.get(n.site),
        missing = s.remaining.get(n.category);
      balances.push({
        scenario,
        ...n,
        assigned: n.requested - missing,
        unmet: missing,
        siteFree: s.free,
        capacityLimited: missing > s.free,
        unplacedInCategory: leftByCategory.get(n.category) ?? 0,
      });
    }
  }
  return { deliveries, balances, surplus, storage, intactRedirects };
}
