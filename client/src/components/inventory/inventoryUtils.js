// Lagerregler. Ändra lowStockLimit här för att justera varningen för lågt saldo.
export const inventoryCategories = ["Virkat", "Stickers", "Pins", "Övrigt"];
// Inventory already uses T+M; sales registrations use T-M. Keep the saved values.
export const inventoryMakers = ["T", "M", "T+M"];
export const lowStockLimit = 5;

export function parseInventoryNumbers(price, quantity) {
  const cleanPrice = String(price).trim().replace(",", ".");
  const cleanQuantity = String(quantity).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleanPrice) || !/^\d+$/.test(cleanQuantity))
    return null;
  const parsedPrice = Number(cleanPrice);
  const parsedQuantity = Number(cleanQuantity);
  if (
    !Number.isFinite(parsedPrice) ||
    !Number.isSafeInteger(parsedQuantity) ||
    parsedQuantity > 2147483647
  )
    return null;
  return { price: parsedPrice, quantity: parsedQuantity };
}

export function stockStatus(quantity) {
  const amount = Number(quantity);
  if (amount === 0) return "empty";
  if (amount > 0 && amount <= lowStockLimit) return "low";
  return "available";
}

export function inventoryTotals(products) {
  return products.reduce(
    (totals, product) => {
      const quantity = Number(product.quantity) || 0;
      totals.quantity += quantity;
      totals.ore += Math.round((Number(product.price) || 0) * 100) * quantity;
      if (stockStatus(quantity) !== "available") totals.low += 1;
      return totals;
    },
    { quantity: 0, ore: 0, low: 0 },
  );
}

export function filterInventory(
  products,
  { query = "", maker = "Alla", category = "Alla", stock = "all" } = {},
) {
  const term = query.trim().toLowerCase();
  return products.filter(
    (product) =>
      (maker === "Alla" || product.maker === maker) &&
      (category === "Alla" || product.category === category) &&
      (stock === "all" || stockStatus(product.quantity) === stock) &&
      String(product.name ?? "")
        .toLowerCase()
        .includes(term),
  );
}

export function groupInventory(products) {
  const groups = new Map();
  for (const product of products) {
    const maker = product.maker || "Okänd";
    if (!groups.has(maker)) groups.set(maker, []);
    groups.get(maker).push(product);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => {
      const index = (value) => {
        const position = inventoryMakers.indexOf(value);
        return position === -1 ? inventoryMakers.length : position;
      };
      return index(a) - index(b) || a.localeCompare(b, "sv");
    })
    .map(([maker, rows]) => ({
      maker,
      products: [...rows].sort((a, b) =>
        String(a.name).localeCompare(String(b.name), "sv"),
      ),
    }));
}

// Sortera innan sidindelning. Maker-läget behåller den tidigare grupperingen.
export function sortInventory(products, sort = "maker") {
  if (sort === "maker")
    return groupInventory(products).flatMap((group) => group.products);
  const name = (a, b) =>
    String(a.name ?? "").localeCompare(String(b.name ?? ""), "sv");
  const comparators = {
    name,
    "name-desc": (a, b) => name(b, a),
    "price-low": (a, b) => Number(a.price) - Number(b.price),
    "price-high": (a, b) => Number(b.price) - Number(a.price),
    "stock-low": (a, b) => Number(a.quantity) - Number(b.quantity),
    "stock-high": (a, b) => Number(b.quantity) - Number(a.quantity),
    newest: (a, b) => Number(b.id) - Number(a.id),
  };
  return [...products].sort(
    (a, b) =>
      (comparators[sort] || name)(a, b) ||
      name(a, b) ||
      Number(a.id) - Number(b.id),
  );
}

export function inventoryStatusCounts(products) {
  return products.reduce(
    (counts, product) => {
      counts[stockStatus(product.quantity)]++;
      return counts;
    },
    { available: 0, low: 0, empty: 0 },
  );
}

// Skicka bara ändrade fält, så att exempelvis ett bildbyte inte skriver över saldot.
export function changedInventoryFields(original, edited) {
  const fields = {};
  for (const key of ["name", "category", "maker"]) {
    if (String(original[key] ?? "") !== edited[key]) fields[key] = edited[key];
  }
  for (const key of ["quantity", "price"]) {
    if (Number(original[key]) !== edited[key]) fields[key] = edited[key];
  }
  if ("quantity" in fields) fields.expectedQuantity = Number(original.quantity);
  return fields;
}
