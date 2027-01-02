// Testar öresavrundning, kombinerade betalsätt och historik över flera dagar.
import test from "node:test";
import assert from "node:assert/strict";
import {
  filterArchives,
  filterSales,
  groupArchives,
  topSoldProducts,
  makerTotal,
  paymentTotals,
  sumSales,
} from "../src/components/sales/salesUtils.js";

const sales = [
  { id: 1, product: "Cat", price: "30.01", payment: "Swish", maker: "T-M" },
  { id: 2, product: "Dog", price: "50", payment: "Swish, Kort", maker: "M" },
  { id: 3, product: "Moon", price: "19.99", payment: "Kontant", maker: "T" },
];
test("currency and shared makers reconcile", () => {
  assert.equal(sumSales(sales), 100);
  assert.equal(makerTotal(sales, "T"), 35);
  assert.equal(makerTotal(sales, "M"), 65);
});
test("multi-payment sales counted once and searchable by each method", () => {
  const amounts = Object.fromEntries(
    paymentTotals(sales).map((x) => [x.name, x.amount]),
  );
  assert.deepEqual(amounts, {
    Swish: 30.01,
    Kort: 0,
    Kontant: 19.99,
    "Kombinerade / övriga": 50,
  });
  assert.equal(filterSales(sales, { payment: "Kort" }).length, 1);
  assert.equal(filterSales(sales, { query: "CAT", maker: "T-M" }).length, 1);
});
test("archive groups the same event across dates", () => {
  const grouped = groupArchives([
    { ...sales[0], conId: 2, title: "Event", date: "2025-01-02" },
    {
      ...sales[1],
      conId: 2,
      title: "Event",
      date: "2025-01-01",
      end_date: "2025-01-03",
    },
  ]);
  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].date, "2025-01-01");
  assert.equal(grouped[0].endDate, "2025-01-03");
  assert.equal(grouped[0].sales.length, 2);
});

test("arkivets maker-filter räknar endast matchande rader och kombineras med år och sökning", () => {
  const archives = groupArchives([
    {
      ...sales[0],
      conId: 1,
      title: "Winter con",
      date: "2025-01-01",
      end_date: "2025-01-03",
    },
    {
      ...sales[1],
      conId: 1,
      title: "Winter con",
      date: "2025-01-02",
      end_date: "2025-01-03",
    },
    {
      ...sales[2],
      conId: 1,
      title: "Winter con",
      date: "2025-01-03",
      end_date: "2025-01-03",
    },
    { ...sales[1], id: 4, conId: 2, title: "Other", date: "2026-02-01" },
    {
      ...sales[2],
      id: 5,
      conId: 3,
      title: "Winter con 2",
      price: 99,
      date: "2025-02-01",
    },
  ]);
  const filtered = filterArchives(archives, {
    year: "2025",
    query: "winter",
    maker: "T",
    sort: "total",
  });
  assert.deepEqual(
    filtered.map((a) => a.id),
    [3, 1],
  );
  assert.deepEqual(
    filtered.map((a) => sumSales(a.sales)),
    [99, 19.99],
  );
  assert.equal(filtered[1].date, "2025-01-01");
  assert.equal(filtered[1].endDate, "2025-01-03");
  assert.deepEqual(
    filterArchives(archives, { maker: "T-M" }).map((a) =>
      a.sales.map((s) => s.id),
    ),
    [[1]],
  );
  assert.equal(
    filterArchives(archives, { maker: "M", year: "2024" }).length,
    0,
  );
  assert.equal(filterArchives(archives).flatMap((a) => a.sales).length, 5);
  assert.equal(archives.find((a) => a.id === 1).sales.length, 3);
});

test("maker-filtrerad topplista grupperar produktnamn och visar högst fem", () => {
  const rows = [
    { product: "B", maker: "T" },
    { product: "B", maker: "T" },
    { product: "A", maker: "T" },
    { product: "A", maker: "T-M" },
    ...["C", "D", "E", "F"].map((product) => ({ product, maker: "T" })),
    { product: "M", maker: "M" },
    { product: "M", maker: "M" },
  ];
  assert.deepEqual(topSoldProducts(filterSales(rows, { maker: "T" })), [
    { product: "B", total_sold: 2 },
    { product: "A", total_sold: 1 },
    { product: "C", total_sold: 1 },
    { product: "D", total_sold: 1 },
    { product: "E", total_sold: 1 },
  ]);
  assert.deepEqual(topSoldProducts([]), []);
});
