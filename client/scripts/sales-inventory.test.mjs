import test from "node:test";
import assert from "node:assert/strict";
import {
  filterSaleInventory,
  saleMaker,
  saleInventoryLabel,
  withSaleInventoryGroups,
} from "../src/components/sales/salesInventoryUtils.js";

const items = [
  { id: 1, name: "Cat Sticker", maker: "T", quantity: 3, price: 35 },
  { id: 2, name: "Cat Sticker", maker: "M", quantity: 1, price: 40 },
  { id: 3, name: "Forest Print", maker: "T+M", quantity: "5", price: 100 },
  { id: 4, name: "Star Sticker", maker: "T-M", quantity: 0, price: 35 },
];

test("mappar inventory-maker till försäljningens maker", () => {
  assert.equal(saleMaker("T+M"), "T-M");
  assert.equal(saleMaker("T-M"), "T-M");
  assert.equal(saleMaker("T"), "T");
  assert.equal(saleMaker("M"), "M");
  assert.equal(saleMaker(null), "");
});

test("visar bara tillgängliga produkter som standard, även om två namn är lika", () => {
  assert.deepEqual(
    filterSaleInventory(items).map((p) => p.id),
    [1, 2, 3],
  );
  assert.deepEqual(
    filterSaleInventory(items, { showEmpty: true }).map((p) => p.id),
    [1, 2, 3, 4],
  );
  assert.deepEqual(
    filterSaleInventory(items, { query: " CAT ", maker: "M" }).map((p) => p.id),
    [2],
  );
  assert.deepEqual(
    filterSaleInventory(items, { maker: "T-M" }).map((p) => p.id),
    [3],
  );
  assert.deepEqual(
    filterSaleInventory(items, { maker: "T-M", showEmpty: true }).map(
      (p) => p.id,
    ),
    [3, 4],
  );
  assert.deepEqual(
    items.map((p) => p.id),
    [1, 2, 3, 4],
  );
});

test("gruppnamn särskiljer varianter med samma namn utan att ändra lagerraderna", () => {
  const rows = [
    { id: 21, group_id: 1, name: "Blå", quantity: 1, maker: "T", price: 150 },
    { id: 22, group_id: "2", name: "Blå", quantity: 2, maker: "M", price: 50 },
    { id: 23, group_id: 1, name: "Grön", quantity: 0, maker: "T", price: 150 },
    {
      id: 24,
      group_id: null,
      name: "Bee Keychain",
      quantity: 3,
      maker: "T",
      price: 30,
    },
    {
      id: 25,
      group_id: 999,
      name: "Sticker",
      quantity: 1,
      maker: "T",
      price: 40,
    },
  ];
  const grouped = withSaleInventoryGroups(rows, [
    { id: "1", name: "Vintermössa" },
    { id: 2, name: "Val" },
  ]);
  assert.equal(saleInventoryLabel(grouped[0]), "Vintermössa – Blå");
  assert.equal(saleInventoryLabel(grouped[1]), "Val – Blå");
  assert.equal(saleInventoryLabel(grouped[3]), "Bee Keychain");
  assert.equal(saleInventoryLabel(grouped[4]), "Sticker");
  assert.equal(grouped[0].name, "Blå");
  assert.equal(grouped[0].id, 21);
  assert.equal(rows[0].groupName, undefined);
  assert.deepEqual(
    filterSaleInventory(grouped, { query: " blå " }).map((row) => row.id),
    [22, 21],
  );
  assert.deepEqual(
    filterSaleInventory(grouped, { query: "VINTERMÖSSA" }).map((row) => row.id),
    [21],
  );
  assert.deepEqual(
    filterSaleInventory(grouped, { query: "blå val", maker: "M" }).map(
      (row) => row.id,
    ),
    [22],
  );
  assert.deepEqual(
    filterSaleInventory(grouped, { query: "vintermössa", showEmpty: true }).map(
      (row) => row.id,
    ),
    [21, 23],
  );
});
