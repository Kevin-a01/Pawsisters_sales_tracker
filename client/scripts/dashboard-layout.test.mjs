import test from "node:test";
import assert from "node:assert/strict";
import {
  dashboardStorageKey,
  dashboardWidgets,
  defaultWidgetOrder,
  moveWidget,
  normalizeWidgetOrder,
  readWidgetOrder,
  saveWidgetOrder,
} from "../src/components/dashboard/dashboardLayout.js";

function memoryStorage(initial) {
  const values = new Map(initial);
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}
test("Standardlayouten innehåller alla tidigare kort; tre valfria tillkommer", () => {
  assert.deepEqual(defaultWidgetOrder, [
    "events",
    "sales",
    "commissions",
    "stock",
    "checklist",
    "actions",
    "history",
  ]);
  assert.equal(dashboardWidgets.length, 10);
  assert.deepEqual(readWidgetOrder(memoryStorage()), defaultWidgetOrder);
});
test("Spara och läs valfri ordning och dolda widgetar", () => {
  const storage = memoryStorage();
  const custom = ["makers", "events", "stock"];
  assert.equal(saveWidgetOrder(custom, storage), true);
  assert.deepEqual(readWidgetOrder(storage), custom);
  assert.equal(saveWidgetOrder([], storage), true);
  assert.deepEqual(readWidgetOrder(storage), []);
});
test("Ogiltig lagring, dubbletter och okända widgetar hanteras", () => {
  assert.deepEqual(
    normalizeWidgetOrder(["stock", "stock", "old", null, "payments"]),
    ["stock", "payments"],
  );
  assert.deepEqual(
    readWidgetOrder(memoryStorage([[dashboardStorageKey, "{fel"]])),
    defaultWidgetOrder,
  );
  assert.deepEqual(
    readWidgetOrder(memoryStorage([[dashboardStorageKey, "{}"]])),
    defaultWidgetOrder,
  );
  const blocked = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
  };
  assert.deepEqual(readWidgetOrder(blocked), defaultWidgetOrder);
  assert.equal(saveWidgetOrder(["stock"], blocked), false);
});
test("Flytta i båda riktningarna utan att mutera den tidigare ordningen", () => {
  const order = ["events", "sales", "stock", "payments"];
  assert.deepEqual(moveWidget(order, "events", "stock"), [
    "sales",
    "stock",
    "events",
    "payments",
  ]);
  assert.deepEqual(moveWidget(order, "payments", "sales"), [
    "events",
    "payments",
    "sales",
    "stock",
  ]);
  assert.deepEqual(order, ["events", "sales", "stock", "payments"]);
  assert.equal(moveWidget(order, "events", "unknown"), order);
  assert.equal(moveWidget(order, "stock", "stock"), order);
});
