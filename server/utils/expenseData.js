// Samma validering används av Express och dummy-servern.
function positiveInteger(value) {
  if (
    !["string", "number"].includes(typeof value) ||
    !/^\d+$/.test(String(value))
  )
    return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

// Utgiftsdatum är en kalenderdag, inte en tidpunkt som ska flyttas mellan tidszoner.
function validDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith("0000")
  )
    return false;
  const date = new Date(value + "T00:00:00Z");
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function parseExpense(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const notes =
    typeof body.notes === "string"
      ? body.notes.trim()
      : body.notes === undefined
        ? ""
        : null;
  const amount = ["string", "number"].includes(typeof body.amount)
    ? String(body.amount).trim().replace(",", ".")
    : "";
  const maker = body.maker === "" || body.maker == null ? null : body.maker;
  if (
    !title ||
    title.length > 160 ||
    notes === null ||
    notes.length > 1000 ||
    !/^\d+(?:\.\d{1,2})?$/.test(amount) ||
    !Number.isFinite(Number(amount)) ||
    Number(amount) <= 0 ||
    Number(amount) > 99999999.99 ||
    !validDate(body.expense_date) ||
    (maker !== null && !["T", "M", "T-M"].includes(maker))
  )
    return null;
  return {
    title,
    amount: Number(amount),
    expense_date: body.expense_date,
    maker,
    notes,
  };
}

module.exports = { parseExpense, positiveInteger };
