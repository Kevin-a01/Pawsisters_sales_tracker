import test from "node:test";
import assert from "node:assert/strict";
import {
  parseCommissionPrice,
  commissionTotals,
  commissionYear,
  commissionYears,
  filterCommissions,
} from "../src/components/commissions/commissionUtils.js";

test("commissionpris stöder svenska decimaler men inte ogiltiga värden", () => {
  assert.equal(parseCommissionPrice(" 55,50 "), 55.5);
  assert.equal(parseCommissionPrice(0), 0);
  assert.equal(parseCommissionPrice("99999999.99"), 99999999.99);
  for (const value of [
    "",
    "12,345",
    "-1",
    "1e2",
    "100000000",
    null,
    NaN,
    true,
    Infinity,
  ])
    assert.equal(parseCommissionPrice(value), null);
});

const rows = [
  {
    id: 1,
    title: "Katt",
    description: "Rosa",
    price: "30.01",
    maker: "T-M",
    created_at: "2026-01-01",
    archived_at: null,
  },
  {
    id: 2,
    title: "Virkad kanin",
    description: "Blå",
    price: 90,
    maker: "M",
    created_at: "2026-01-03",
    archived_at: null,
  },
  {
    id: 3,
    title: "Nyckelring",
    description: "Rosa",
    price: 20,
    maker: "T",
    created_at: "2026-01-02",
    archived_at: "2026-01-05",
  },
];
test("delad commission fördelas i ören utan att något öre försvinner", () => {
  assert.deepEqual(commissionTotals(rows), {
    count: 3,
    total: 140.01,
    T: 35.01,
    M: 105,
  });
});
test("pågående, lagrade, sökning, maker och sortering kan kombineras", () => {
  assert.deepEqual(
    filterCommissions(rows).map((row) => row.id),
    [2, 1],
  );
  assert.deepEqual(
    filterCommissions(rows, { query: " ROSA ", maker: "T-M" }).map(
      (row) => row.id,
    ),
    [1],
  );
  assert.deepEqual(
    filterCommissions(rows, { archived: true, query: "rosa" }).map(
      (row) => row.id,
    ),
    [3],
  );
  assert.deepEqual(
    filterCommissions(rows, { sort: "price-low" }).map((row) => row.id),
    [1, 2],
  );
  assert.deepEqual(
    rows.map((row) => row.id),
    [1, 2, 3],
  );
});

test("årsfiltret använder skapandeår för pågående och lagringsår för lagrade", () => {
  const dated = [
    {
      ...rows[0],
      id: 11,
      created_at: new Date(2025, 11, 31, 23).toISOString(),
    },
    { ...rows[1], id: 12, created_at: new Date(2026, 0, 1, 0).toISOString() },
    {
      ...rows[2],
      id: 13,
      created_at: new Date(2025, 11, 31, 23).toISOString(),
      archived_at: new Date(2026, 0, 1, 0).toISOString(),
    },
    {
      ...rows[2],
      id: 14,
      created_at: new Date(2024, 5, 1, 12).toISOString(),
      archived_at: new Date(2025, 5, 1, 12).toISOString(),
    },
  ];
  assert.deepEqual(commissionYears(dated), ["2026", "2025"]);
  assert.equal(commissionYear(dated[2]), "2026");
  assert.equal(commissionYear({ created_at: null }), "");
  assert.equal(commissionYear({ created_at: "invalid" }), "");
  assert.deepEqual(
    filterCommissions(dated, { year: "2025" }).map((row) => row.id),
    [11],
  );
  assert.deepEqual(
    filterCommissions(dated, { year: "2026" }).map((row) => row.id),
    [12],
  );
  assert.deepEqual(
    filterCommissions(dated, { archived: true, year: "2025" }).map(
      (row) => row.id,
    ),
    [14],
  );
  assert.deepEqual(
    filterCommissions(dated, { archived: true, year: "2026" }).map(
      (row) => row.id,
    ),
    [13],
  );
  assert.deepEqual(
    filterCommissions(dated, { archived: true, year: "2024" }),
    [],
  );
  assert.deepEqual(
    commissionTotals(
      filterCommissions(dated, { year: "2025", maker: "T-M", query: "rosa" }),
    ),
    { count: 1, total: 30.01, T: 15.01, M: 15 },
  );
  assert.equal(
    commissionTotals(filterCommissions(dated, { year: "2026", maker: "T" }))
      .total,
    0,
  );
});
