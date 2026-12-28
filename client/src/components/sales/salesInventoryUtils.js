// Inventory använder även "T+M", medan försäljning och rapporter använder "T-M".
export const saleMaker = (maker) => {
  const value = String(maker ?? "")
    .trim()
    .toUpperCase();
  if (value === "T+M" || value === "T-M") return "T-M";
  return ["T", "M"].includes(value) ? value : "";
};

// Sök bland de faktiska lagerraderna. Varianter fungerar som individuella produkter.
export function filterSaleInventory(
  items,
  { query = "", maker = "", showEmpty = false } = {},
) {
  const term = query.trim().toLowerCase();
  return items
    .filter(
      (item) =>
        (showEmpty || Number(item.quantity) > 0) &&
        (!maker || saleMaker(item.maker) === maker) &&
        String(item.name ?? "")
          .toLowerCase()
          .includes(term),
    )
    .sort(
      (a, b) =>
        String(a.name ?? "").localeCompare(String(b.name ?? ""), "sv") ||
        Number(a.id) - Number(b.id),
    );
}
