// Årsfilter och summeringar använder utgiftens datum, inte registreringsdagen.
export const expenseMakers = ["T", "M", "T-M"];
export const expenseYear = (item) =>
  String(item.expense_date ?? "").slice(0, 4);
export const expenseYears = (items) =>
  [...new Set(items.map(expenseYear).filter(Boolean))].sort().reverse();

export function parseExpenseAmount(value) {
  const text = String(value ?? "")
    .trim()
    .replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return null;
  const amount = Number(text);
  return amount > 0 && amount <= 99999999.99 ? amount : null;
}

// Räkna i ören så att även många utgifter med decimaler summeras korrekt.
export function sumExpenses(items) {
  return (
    items.reduce(
      (sum, item) => sum + Math.round(Number(item.amount) * 100),
      0,
    ) / 100
  );
}

export function filterExpenses(
  items,
  { year = "", maker = "", query = "", sort = "new" } = {},
) {
  const needle = query.trim().toLocaleLowerCase("sv");
  return items
    .filter(
      (item) =>
        (!year || expenseYear(item) === year) &&
        (!maker || (maker === "none" ? !item.maker : item.maker === maker)) &&
        (!needle ||
          [item.title, item.notes].some((value) =>
            String(value ?? "")
              .toLocaleLowerCase("sv")
              .includes(needle),
          )),
    )
    .sort((a, b) => {
      const latest =
        b.expense_date.localeCompare(a.expense_date) ||
        Number(b.id) - Number(a.id);
      if (sort === "old") return -latest;
      if (sort === "amount")
        return Number(b.amount) - Number(a.amount) || latest;
      return latest;
    });
}
