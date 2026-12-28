// Priser är beställningsvärden och blandas inte med konventens sålda produkter.
import { makerTotal, sumSales } from "../sales/salesUtils.js";

export const commissionMakers = ["T", "M", "T-M"];
export function parseCommissionPrice(value) {
  if (!["number", "string"].includes(typeof value)) return null;
  const text = String(value).trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return null;
  const price = Number(text);
  return Number.isFinite(price) && price <= 99999999.99 ? price : null;
}
export function commissionTotals(items) {
  return {
    count: items.length,
    total: sumSales(items),
    T: makerTotal(items, "T"),
    M: makerTotal(items, "M"),
  };
}
export function commissionDate(value) {
  if (!value) return "–";
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString("sv-SE", { dateStyle: "medium" })
    : "–";
}
export function filterCommissions(
  items,
  { archived = false, query = "", maker = "", sort = "newest" } = {},
) {
  const term = query.trim().toLowerCase();
  const date = (item) =>
    new Date(archived ? item.archived_at : item.created_at).getTime() || 0;
  const name = (a, b) => a.title.localeCompare(b.title, "sv");
  const comparators = {
    newest: (a, b) => date(b) - date(a),
    oldest: (a, b) => date(a) - date(b),
    "price-high": (a, b) => Number(b.price) - Number(a.price),
    "price-low": (a, b) => Number(a.price) - Number(b.price),
    name,
  };
  return items
    .filter(
      (item) =>
        Boolean(item.archived_at) === archived &&
        (!maker || item.maker === maker) &&
        (String(item.title ?? "")
          .toLowerCase()
          .includes(term) ||
          String(item.description ?? "")
            .toLowerCase()
            .includes(term)),
    )
    .sort(
      (a, b) =>
        (comparators[sort] || comparators.newest)(a, b) ||
        Number(b.id) - Number(a.id),
    );
}
