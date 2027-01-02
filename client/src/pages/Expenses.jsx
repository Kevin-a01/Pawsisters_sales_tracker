// Utgiftsfliken: registrering, historik, årsfilter och summeringar.
import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Pencil,
  Plus,
  ReceiptText,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import SalesLayout, {
  field,
  panel,
  primary,
  secondary,
} from "../components/sales/SalesLayout";
import { money } from "../components/sales/salesUtils";
import ExpenseDialog from "../components/expenses/ExpenseDialog";
import {
  createExpense,
  deleteExpense,
  getExpenses,
  updateExpense,
} from "../components/expenses/expenseApi";
import {
  expenseMakers,
  expenseYear,
  expenseYears,
  filterExpenses,
  sumExpenses,
} from "../components/expenses/expenseUtils";

const pageSize = 10;
const makerColors = {
  T: "bg-[#eae1fa] text-[#76569f]",
  M: "bg-[#fcebdc] text-[#99653d]",
  "T-M": "bg-[#e2f1e7] text-[#426f58]",
};

export default function Expenses() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [year, setYear] = useState("");
  const [maker, setMaker] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("new");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    document.title = "Pawsisters – Utgifter";
  }, []);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    getExpenses()
      .then((rows) => {
        if (!cancelled) setItems(rows);
      })
      .catch(() => {
        if (!cancelled)
          setError(
            "Kunde inte hämta utgifter. Kontrollera servern och att tabellen expenses finns i databasen.",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [retry]);

  const years = expenseYears(items);
  if (year && !years.includes(year)) years.push(year);
  // Summera alla matchande rader innan paginering, även när listan har flera sidor.
  const filtered = filterExpenses(items, { year, maker, query, sort });
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  function refresh() {
    setNotice("");
    setRetry((n) => n + 1);
  }

  async function save(values, item) {
    const { expense } = item
      ? await updateExpense(item, values)
      : await createExpense(values);
    if (!expense) throw new Error("Missing expense");
    setItems((previous) =>
      item
        ? previous.map((old) => (old.id === expense.id ? expense : old))
        : [expense, ...previous],
    );
    // Om en utgift flyttas till ett annat år ska den inte försvinna bakom filtret.
    if (year && year !== expenseYear(expense)) setYear(expenseYear(expense));
    if (maker && !filterExpenses([expense], { maker }).length) setMaker("");
    if (query && !filterExpenses([expense], { query }).length) setQuery("");
    setPage(1);
    setDialog(null);
    setNotice(item ? "Utgiften har uppdaterats ♡" : "Utgiften har sparats ♡");
  }

  async function remove(item) {
    await deleteExpense(item);
    setItems((previous) => previous.filter((row) => row.id !== item.id));
    setDialog(null);
    setNotice("Utgiften har tagits bort.");
  }

  return (
    <SalesLayout section="expenses">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Utgifter ♡</h1>
          <p className="mt-2 text-sm text-[#986c84]">
            Håll koll på kostnader för material och konvent.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={secondary}
            disabled={loading}
            onClick={refresh}
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />{" "}
            Uppdatera
          </button>
          <button
            type="button"
            className={primary}
            disabled={loading || Boolean(error)}
            onClick={() => {
              setNotice("");
              setDialog({ item: null });
            }}
          >
            <Plus size={18} /> Ny utgift
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="min-w-0 rounded-2xl bg-[#FCD4DF] p-4 text-[#9b416b] sm:p-5">
          <Coins size={22} />
          <p className="mt-3 text-sm font-medium">
            Totala utgifter{year ? " · " + year : ""}
          </p>
          <p
            className="mt-1 break-words text-xl font-bold tabular-nums sm:text-2xl"
            data-testid="expense-total"
          >
            {loading || error ? "—" : money(sumExpenses(filtered))}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl bg-[#eae1fa] p-4 text-[#76569f] sm:p-5">
          <ReceiptText size={22} />
          <p className="mt-3 text-sm font-medium">Antal utgifter</p>
          <p className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">
            {loading || error ? "—" : filtered.length}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        <div className="relative col-span-2 min-w-0 sm:min-w-48 sm:flex-1">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#b4879e]"
          />
          <input
            aria-label="Sök utgifter"
            placeholder="Sök utgifter..."
            className={field + " pl-9"}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          aria-label="Filtrera år"
          className={field + " min-w-0 sm:w-auto"}
          value={year}
          onChange={(e) => {
            setYear(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Alla år</option>
          {years.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        <select
          aria-label="Filtrera maker"
          className={field + " min-w-0 sm:w-auto"}
          value={maker}
          onChange={(e) => {
            setMaker(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Alla makers</option>
          {expenseMakers.map((value) => (
            <option key={value}>{value}</option>
          ))}
          <option value="none">Ingen maker</option>
        </select>
        <select
          aria-label="Sortera utgifter"
          className={field + " col-span-2 min-w-0 sm:w-auto"}
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
        >
          <option value="new">Senaste först</option>
          <option value="old">Äldsta först</option>
          <option value="amount">Högst belopp</option>
        </select>
      </div>

      <div className="mb-3 mt-6 flex items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">Registrerade utgifter</h2>
        {(year || query || maker) && (
          <button
            type="button"
            className="text-sm font-medium text-[#a75e81] underline"
            onClick={() => {
              setYear("");
              setMaker("");
              setQuery("");
              setPage(1);
            }}
          >
            Rensa filter
          </button>
        )}
      </div>
      {notice && (
        <p
          role="status"
          className="mb-3 rounded-xl bg-[#e2f1e7] p-3 text-sm text-[#426f58]"
        >
          {notice}
        </p>
      )}
      {loading ? (
        <p role="status" className={panel}>
          Hämtar utgifter…
        </p>
      ) : error ? (
        <div role="alert" className={panel}>
          <p>{error}</p>
          <button className={secondary + " mt-3"} onClick={refresh}>
            Försök igen
          </button>
        </div>
      ) : !visible.length ? (
        <div className={panel + " py-8 text-center"}>
          <ReceiptText size={30} className="mx-auto mb-2 text-[#ae6b8c]" />
          <p className="font-semibold">
            {year || query || maker
              ? "Inga matchande utgifter ♡"
              : "Inga utgifter registrerade ännu ♡"}
          </p>
        </div>
      ) : (
        <>
          <ul className={panel + " divide-y divide-[#f4e8ee] !py-1"}>
            {visible.map((item) => (
              <li
                key={item.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-x-5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF2F6] text-[#a75e81]">
                    <ReceiptText size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="break-words font-bold">{item.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#986c84]">
                      <time dateTime={item.expense_date}>
                        {item.expense_date}
                      </time>
                      {item.maker && (
                        <span
                          className={
                            "rounded-md px-2 py-0.5 font-semibold " +
                            makerColors[item.maker]
                          }
                        >
                          {item.maker}
                        </span>
                      )}
                    </div>
                    {item.notes && (
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-[#986c84]">
                        {item.notes}
                      </p>
                    )}
                  </div>
                </div>
                <p className="max-w-[35vw] break-words text-right font-bold tabular-nums text-[#86546e]">
                  {money(item.amount)}
                </p>
                <div className="col-span-2 flex justify-end gap-2 sm:col-span-1">
                  <button
                    type="button"
                    className={secondary + " !p-2"}
                    aria-label={"Redigera " + item.title}
                    onClick={() => {
                      setNotice("");
                      setDialog({ item });
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    className={secondary + " !p-2 text-[#a75e81]"}
                    aria-label={"Ta bort " + item.title}
                    onClick={() => {
                      setNotice("");
                      setDialog({ item, deleting: true });
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-[#986c84]">
              <span>
                Visar {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, filtered.length)} av{" "}
                {filtered.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className={secondary + " !p-2"}
                  aria-label="Föregående sida"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  <ChevronLeft size={17} />
                </button>
                <span>
                  {currentPage} / {pages}
                </span>
                <button
                  type="button"
                  className={secondary + " !p-2"}
                  aria-label="Nästa sida"
                  disabled={currentPage === pages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {dialog && (
        <ExpenseDialog
          key={(dialog.item?.id ?? "new") + String(Boolean(dialog.deleting))}
          item={dialog.item}
          deleting={dialog.deleting}
          onClose={() => setDialog(null)}
          onSave={save}
          onDelete={remove}
        />
      )}
    </SalesLayout>
  );
}
