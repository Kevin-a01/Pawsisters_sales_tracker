// Dashboarden räknar på befintliga data, utan att skapa försäljningar eller ändra lager.
import { dateKey } from "../calendar/calendarUtils.js";
import {
  inventoryStatusCounts,
  stockStatus,
  inventoryTotals,
  totalRemainingToMake,
} from "../inventory/inventoryUtils.js";
import {
  saleInventoryLabel,
  withSaleInventoryGroups,
} from "../sales/salesInventoryUtils.js";
import { makerTotal, paymentTotals, sumSales } from "../sales/salesUtils.js";

export function activeOverview(conventions, sales) {
  const active = conventions.map((con) => ({
    ...con,
    sales: sales.filter(
      (sale) => String(sale.conid ?? sale.conId ?? "") === String(con.id),
    ),
  }));
  const knownIds = new Set(active.map((con) => String(con.id)));
  const other = sales.filter(
    (sale) => !knownIds.has(String(sale.conid ?? sale.conId ?? "")),
  );
  return {
    active,
    otherCount: other.length,
    otherTotal: sumSales(other),
    count: sales.length,
    total: sumSales(sales),
  };
}

// API:t innehåller även andra event än konvent. Välj närmaste kalenderdag, inte ett antaget konvent.
export function upcomingOverview(events, today) {
  return events
    .filter((event) => event.date && dateKey(event.date) >= today)
    .sort(
      (a, b) =>
        dateKey(a.date).localeCompare(dateKey(b.date)) ||
        Number(a.id) - Number(b.id),
    )
    .slice(0, 3);
}
export function stockOverview(products, groups) {
  const counts = inventoryStatusCounts(products);
  const attention = withSaleInventoryGroups(products, groups)
    .filter((item) => ["empty", "low"].includes(stockStatus(item.quantity)))
    .sort(
      (a, b) =>
        Number(a.quantity) - Number(b.quantity) ||
        saleInventoryLabel(a).localeCompare(saleInventoryLabel(b), "sv"),
    );
  const totals = inventoryTotals(products);
  return {
    ...counts,
    attention,
    quantity: totals.quantity,
    value: totals.ore / 100,
    remaining: totalRemainingToMake(products),
  };
}
export function commissionOverview(items) {
  const open = items.filter((item) => !item.archived_at);
  return {
    count: open.length,
    total: sumSales(open),
    recent: [...open]
      .sort(
        (a, b) =>
          String(b.created_at).localeCompare(String(a.created_at)) ||
          Number(b.id) - Number(a.id),
      )
      .slice(0, 3),
  };
}
export function checklistOverview(tasks) {
  const pending = tasks.filter((task) => !task.completed);
  return {
    count: tasks.length,
    completed: tasks.length - pending.length,
    pending,
  };
}

// Använd befintliga försäljningsberäkningar: T-M delas i hela ören och
// kombinerade betalsätt räknas bara en gång. Endast aktiva, ej lagrade försäljningar.
export function salesBreakdown(sales) {
  return {
    payments: paymentTotals(sales),
    makers: ["T", "M"].map((maker) => ({
      maker,
      amount: makerTotal(sales, maker),
    })),
  };
}
