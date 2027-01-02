import test from "node:test";
import assert from "node:assert/strict";
import {
  expenseYears,
  filterExpenses,
  parseExpenseAmount,
  sumExpenses,
} from "../src/components/expenses/expenseUtils.js";

const items = [
  {
    id: 1,
    title: "Garn",
    amount: "12.39",
    expense_date: "2026-01-01",
    maker: "T",
    notes: "Plushies",
  },
  {
    id: 2,
    title: "Bordsavgift",
    amount: "0.61",
    expense_date: "2025-12-31",
    maker: "T-M",
    notes: "",
  },
  {
    id: 3,
    title: "Sax",
    amount: "5.01",
    expense_date: "2026-12-31",
    maker: null,
    notes: "Garn",
  },
  {
    id: 4,
    title: "Papper",
    amount: "10.00",
    expense_date: "2026-12-31",
    maker: "M",
    notes: "",
  },
];

test("årsfilter följer sparad kalenderdag, även vid årsskifte", () => {
  assert.deepEqual(expenseYears(items), ["2026", "2025"]);
  const filtered = filterExpenses(items, { year: "2026" });
  assert.deepEqual(
    filtered.map((row) => row.id),
    [4, 3, 1],
  );
  assert.equal(sumExpenses(filtered), 27.4);
  assert.equal(sumExpenses(filterExpenses(items, { year: "2025" })), 0.61);
  assert.equal(sumExpenses(filterExpenses(items, { year: "2024" })), 0);
});

test("maker, sökning och sortering kan kombineras utan att ändra ursprungslistan", () => {
  assert.deepEqual(
    filterExpenses(items, { year: "2026", query: "GARN", sort: "amount" }).map(
      (row) => row.id,
    ),
    [1, 3],
  );
  assert.deepEqual(
    filterExpenses(items, { maker: "T" }).map((row) => row.id),
    [1],
  );
  assert.deepEqual(
    filterExpenses(items, { maker: "T-M" }).map((row) => row.id),
    [2],
  );
  assert.deepEqual(
    filterExpenses(items, { maker: "none" }).map((row) => row.id),
    [3],
  );
  assert.deepEqual(
    filterExpenses(items, { sort: "old" }).map((row) => row.id),
    [2, 1, 3, 4],
  );
  assert.deepEqual(
    items.map((row) => row.id),
    [1, 2, 3, 4],
  );
  assert.equal(sumExpenses(items), 28.01);
});

test("belopp stöder kommatecken och validerar gränser", () => {
  assert.equal(parseExpenseAmount(" 12,39 "), 12.39);
  assert.equal(parseExpenseAmount("99999999.99"), 99999999.99);
  for (const bad of [
    null,
    "",
    0,
    -1,
    "1.001",
    "100000000",
    "1e2",
    "Infinity",
  ]) {
    assert.equal(parseExpenseAmount(bad), null);
  }
  assert.equal(sumExpenses([{ amount: 0.1 }, { amount: 0.2 }]), 0.3);
});
