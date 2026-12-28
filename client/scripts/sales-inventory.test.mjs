import test from "node:test";
import assert from "node:assert/strict";
import {
  filterSaleInventory,
  saleMaker,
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
