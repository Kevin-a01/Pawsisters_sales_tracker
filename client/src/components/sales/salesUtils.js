// Försäljningens beräkningar, sökfilter och gruppering av historiken.
export const makers = ["T", "M", "T-M"];
export const methods = ["Swish", "Kort", "Kontant"];

export const money = (amount) =>
  new Intl.NumberFormat("sv-SE", { style: "currency", currency: "SEK", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);

// Räkna i hela ören. Vid delning får T ett eventuellt udda öre.
const ore = (amount) => Math.round((Number(amount) || 0) * 100);
export const sumSales = (sales) => sales.reduce((sum, sale) => sum + ore(sale.price), 0) / 100;

export function makerTotal(sales, maker) {
  return sales.reduce((sum, sale) => {
    const price = ore(sale.price);
    if (sale.maker === maker) return sum + price;
    if (sale.maker === "T-M") {
      // Preserve the total even when a shared sale contains an odd öre.
      return sum + (maker === "T" ? Math.ceil(price / 2) : Math.floor(price / 2));
    }
    return sum;
  }, 0) / 100;
}

export const paymentMethods = (payment) =>
  String(payment ?? "").split(",").map((method) => method.trim()).filter(Boolean);

// Flera betalsätt på en rad räknas en gång under kombinerade betalningar.
export function paymentTotals(sales) {
  const groups = [...methods, "Kombinerade / övriga"];
  return groups.map((name) => ({
    name,
    amount: sumSales(sales.filter((sale) => {
      const payments = paymentMethods(sale.payment);
      const single = payments.length === 1 && methods.includes(payments[0]);
      return single ? payments[0] === name : name === "Kombinerade / övriga";
    })),
  }));
}

export const dateKey = (date) => String(date ?? "").slice(0, 10);

export function filterSales(sales, { query = "", maker = "", payment = "", date = "" } = {}) {
  return sales.filter((sale) =>
    String(sale.product ?? "").toLowerCase().includes(query.trim().toLowerCase()) &&
    (!maker || sale.maker === maker) &&
    (!payment || paymentMethods(sale.payment).includes(payment)) &&
    (!date || dateKey(sale.date ?? sale.created_at) === date)
  );
}

// Gruppera efter konventets id så att flera dagar hamnar i samma arkiv.
export function groupArchives(sales) {
  const grouped = new Map();
  for (const sale of sales) {
    const id = sale.conId ?? sale.conid;
    if (id == null) continue;
    const date = dateKey(sale.date);
    const end = dateKey(sale.end_date) || date;
    let con = grouped.get(String(id));
    if (!con) {
      con = { id, title: sale.title || "Konvent", date, endDate: end, sales: [] };
      grouped.set(String(id), con);
    }
    if (date && (!con.date || date < con.date)) con.date = date;
    if (end > con.endDate) con.endDate = end;
    con.sales.push(sale);
  }
  return [...grouped.values()].sort((a, b) => b.date.localeCompare(a.date));
}
