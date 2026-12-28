// Inventory använder även "T+M", medan försäljning och rapporter använder "T-M".
export const saleMaker = (maker) => {
  const value = String(maker ?? "")
    .trim()
    .toUpperCase();
  if (value === "T+M" || value === "T-M") return "T-M";
  return ["T", "M"].includes(value) ? value : "";
};

// Koppla gruppens namn till varje lagerrad, utan att ändra namnet eller ID:t som skickas till API:t.
export function withSaleInventoryGroups(items, groups) {
  const names = new Map(groups.map((group) => [String(group.id), group.name]));
  return items.map((item) => ({
    ...item,
    groupName:
      item.group_id == null ? "" : names.get(String(item.group_id)) || "",
  }));
}

export const saleInventoryLabel = (item) =>
  item.groupName ? item.groupName + " – " + item.name : item.name;

// Sök på både produktgrupp och variant, även i kombination.
export function filterSaleInventory(
  items,
  { query = "", maker = "", showEmpty = false } = {},
) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const searchable = (item) =>
    [item.groupName, item.name].filter(Boolean).join(" ").toLowerCase();
  return items
    .filter(
      (item) =>
        (showEmpty || Number(item.quantity) > 0) &&
        (!maker || saleMaker(item.maker) === maker) &&
        terms.every((term) => searchable(item).includes(term)),
    )
    .sort(
      (a, b) =>
        String(a.name ?? "").localeCompare(String(b.name ?? ""), "sv") ||
        String(a.groupName ?? "").localeCompare(
          String(b.groupName ?? ""),
          "sv",
        ) ||
        Number(a.id) - Number(b.id),
    );
}
