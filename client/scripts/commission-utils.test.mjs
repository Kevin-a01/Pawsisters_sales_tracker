import test from "node:test";
import assert from "node:assert/strict";
import {
  parseCommissionPrice,
  commissionTotals,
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
