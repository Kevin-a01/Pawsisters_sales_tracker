import test from "node:test";
import assert from "node:assert/strict";
import {
  activeOverview,
  upcomingOverview,
  stockOverview,
  commissionOverview,
  checklistOverview,
  salesBreakdown,
} from "../src/components/dashboard/dashboardUtils.js";

test("aktiv försäljning summerar alla ännu ej lagrade rader, även utan konvent", () => {
  const overview = activeOverview(
    [
      { id: 1, title: "Testkonvent" },
      { id: 2, title: "Tomt" },
    ],
    [
      { id: 10, conid: "1", price: "30.01" },
      { id: 11, conid: null, price: 20 },
      { id: 12, conId: 99, price: "10.10" },
    ],
  );
  assert.equal(overview.count, 3);
  assert.equal(overview.total, 60.11);
  assert.equal(overview.active[0].sales.length, 1);
  assert.equal(overview.active[1].sales.length, 0);
  assert.equal(overview.otherCount, 2);
  assert.equal(overview.otherTotal, 30.1);
  assert.deepEqual(activeOverview([], []), {
    active: [],
    otherCount: 0,
    otherTotal: 0,
    count: 0,
    total: 0,
  });
});

test("närmaste event ordnas efter kalenderdag utan att tolka titeln som konvent", () => {
  const events = [
    { id: 5, date: "2027-01-03", title: "Konvent" },
    { id: 4, date: "2026-12-29T00:00:00.000Z", title: "Packa" },
    { id: 3, date: "2026-12-28", title: "Tidigare" },
    { id: 1, date: "2026-12-29", title: "Planera" },
    { id: 6, date: "2027-01-04", title: "Event" },
  ];
  assert.deepEqual(
    upcomingOverview(events, "2026-12-29").map((e) => e.id),
    [1, 4, 5],
  );
  assert.equal(events[0].id, 5);
  assert.deepEqual(upcomingOverview([], "2026-12-29"), []);
});

test("lågt saldo och slutsålda räknas separat, med rätt variantgrupp", () => {
  const stock = stockOverview(
    [
      { id: 1, name: "Blå", group_id: 7, quantity: 0 },
      { id: 2, name: "Blå", group_id: 8, quantity: 5 },
      { id: 3, name: "Grön", group_id: 7, quantity: 6 },
    ],
    [
      { id: 7, name: "Potion" },
      { id: 8, name: "Val" },
    ],
  );
  assert.equal(stock.empty, 1);
  assert.equal(stock.low, 1);
  assert.equal(stock.available, 1);
  assert.deepEqual(
    stock.attention.map((item) => [item.id, item.groupName]),
    [
      [1, "Potion"],
      [2, "Val"],
    ],
  );
});

test("dashboarden tar bara med pågående commissions, inte historik eller betalningar", () => {
  const result = commissionOverview([
    { id: 1, price: "250.50", archived_at: null, created_at: "2026-12-27" },
    { id: 2, price: 300, archived_at: "2026-12-29", created_at: "2026-12-20" },
    { id: 3, price: "100.25", archived_at: null, created_at: "2026-12-28" },
  ]);
  assert.equal(result.count, 2);
  assert.equal(result.total, 350.75);
  assert.deepEqual(
    result.recent.map((item) => item.id),
    [3, 1],
  );
});
test("checklistan räknar endast uppgifter för den hämtade dagen", () => {
  const tasks = [
    { task_id: 1, completed: true },
    { task_id: 2, completed: false },
  ];
  assert.deepEqual(checklistOverview(tasks), {
    count: 2,
    completed: 1,
    pending: [tasks[1]],
  });
  assert.deepEqual(checklistOverview([]), {
    count: 0,
    completed: 0,
    pending: [],
  });
});

test("Widgetar för betalsätt och maker återanvänder försäljningens summeringar", () => {
  const overview = salesBreakdown([
    { price: 10.01, maker: "T-M", payment: "Swish" },
    { price: 20, maker: "T", payment: "Kort" },
    { price: 30, maker: "M", payment: "Swish, Kontant" },
  ]);
  assert.deepEqual(overview.makers, [
    { maker: "T", amount: 25.01 },
    { maker: "M", amount: 35 },
  ]);
  assert.deepEqual(overview.payments, [
    { name: "Swish", amount: 10.01 },
    { name: "Kort", amount: 20 },
    { name: "Kontant", amount: 0 },
    { name: "Kombinerade / övriga", amount: 30 },
  ]);
});
