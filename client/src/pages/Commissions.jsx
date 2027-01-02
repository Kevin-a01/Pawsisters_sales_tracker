// Commission-fliken. Pågående och Lagrade är två vyer av samma beställningar.
import { createElement, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Coins,
  Flower2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import SalesLayout, {
  field,
  panel,
  primary,
  secondary,
} from "../components/sales/SalesLayout";
import { money } from "../components/sales/salesUtils";
import CommissionCard from "../components/commissions/CommissionCard";
import {
  CommissionActionDialog,
  CommissionDetailDialog,
  CommissionFormDialog,
} from "../components/commissions/CommissionDialogs";
import {
  archiveCommission,
  createCommission,
  deleteCommission,
  getCommissions,
  restoreCommission,
  updateCommission,
} from "../components/commissions/commissionApi";
import {
  commissionMakers,
  commissionTotals,
  commissionYear,
  commissionYears,
  filterCommissions,
} from "../components/commissions/commissionUtils";

export default function Commissions() {
  const [params, setParams] = useSearchParams();
  const archived = params.get("view") === "history";
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [maker, setMaker] = useState("");
  const [year, setYear] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retry, setRetry] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const mutationLock = useRef(false);

  useEffect(() => {
    document.title = "Pawsisters – Commissions";
  }, []);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    getCommissions()
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch(() => {
        if (!cancelled)
          setError(
            "Kunde inte hämta commissions. Kontrollera servern och databasmigreringen.",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [retry]);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timeout);
  }, [notice]);

  // Samma årsval finns i båda vyerna, även när ett visst år saknar beställningar.
  const years = commissionYears(items);
  if (year && !years.includes(year)) years.push(year);
  const yearItems = items.filter(
    (item) => !year || commissionYear(item) === year,
  );
  const openCount = yearItems.filter((item) => !item.archived_at).length;
  const archivedCount = yearItems.length - openCount;
  // Summeringar omfattar alla matchande beställningar, före paginering.
  const filtered = filterCommissions(items, {
    archived,
    query,
    maker,
    year,
    sort,
  });
  const totals = commissionTotals(filtered);
  const pageSize = 12;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  function changeView(history) {
    setParams(history ? { view: "history" } : {});
    setPage(1);
    setNotice("");
  }

  function refresh() {
    setLoading(true);
    setNotice("");
    setRetry((previous) => previous + 1);
  }

  function openForm(item = null) {
    setDialog({ kind: "form", item });
  }
  function openDetails(item) {
    setDialog({ kind: "detail", item });
  }
  function openAction(action, item) {
    setDialog({ kind: "action", action, item });
  }

  // Förhindra dubbelklick och visa endast serverns bekräftade ändringar.
  async function mutate(fn) {
    if (mutationLock.current || loading) throw new Error("Busy");
    mutationLock.current = true;
    setBusy(true);
    setNotice("");
    try {
      return await fn();
    } finally {
      setBusy(false);
      mutationLock.current = false;
    }
  }

  async function save(values, item) {
    const { commission } = await mutate(() =>
      item ? updateCommission(item, values) : createCommission(values),
    );
    if (!commission) throw new Error("Missing commission");
    setItems((previous) =>
      item
        ? previous.map((old) => (old.id === commission.id ? commission : old))
        : [commission, ...previous],
    );
    if (!item) {
      changeView(false);
      setQuery("");
      setMaker("");
      setYear("");
      setSort("newest");
    }
    setDialog(null);
    setNotice(item ? "Beställningen har uppdaterats ♡" : "Commission skapad ♡");
  }

  async function confirmAction(action, item) {
    if (action === "delete") {
      await mutate(() => deleteCommission(item));
      setItems((previous) => previous.filter((row) => row.id !== item.id));
    } else {
      const { commission } = await mutate(() =>
        action === "archive"
          ? archiveCommission(item)
          : restoreCommission(item),
      );
      if (!commission) throw new Error("Missing commission");
      setItems((previous) =>
        previous.map((row) => (row.id === commission.id ? commission : row)),
      );
    }
    setDialog(null);
    setNotice(
      action === "archive"
        ? "Commission lagrad ♡"
        : action === "restore"
          ? "Beställningen är pågående igen."
          : "Beställningen har tagits bort.",
    );
  }

  const cards = [
    {
      label: archived ? "Lagrade beställningar" : "Pågående beställningar",
      value: totals.count,
      Icon: archived ? Archive : ClipboardList,
      color: "bg-[#FCD4DF] text-[#9b416b]",
    },
    {
      label: "Beställningsvärde",
      value: money(totals.total),
      Icon: Coins,
      color: "bg-[#e2f1e7] text-[#426f58]",
    },
    {
      label: "T:s del",
      value: money(totals.T),
      Icon: Sparkles,
      color: "bg-[#eae1fa] text-[#76569f]",
    },
    {
      label: "M:s del",
      value: money(totals.M),
      Icon: Flower2,
      color: "bg-[#fcebdc] text-[#99653d]",
    },
  ];

  return (
    <SalesLayout section="commissions">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Commissions ♡</h1>
          <p className="mt-2 text-sm text-[#986c84]">
            Era specialbeställningar, från idé till färdigt arbete.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={secondary}
            disabled={loading || busy}
            onClick={refresh}
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />{" "}
            Uppdatera
          </button>
          <button
            type="button"
            className={primary}
            disabled={loading || busy || Boolean(error)}
            onClick={() => openForm()}
          >
            <Plus size={18} /> Ny commission
          </button>
        </div>
      </div>

      <div
        role="group"
        aria-label="Commissionvy"
        className="mb-4 inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-[#FCD4DF] bg-white p-1.5"
      >
        {[
          [false, "Pågående", openCount, ClipboardList],
          [true, "Lagrade", archivedCount, Archive],
        ].map(([history, label, count, Icon]) => (
          <button
            key={label}
            type="button"
            aria-pressed={archived === history}
            onClick={() => changeView(history)}
            className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold ${archived === history ? "bg-[#FCD4DF] text-[#86546e]" : "text-[#986c84] hover:bg-[#fef2f6]"}`}
          >
            {createElement(Icon, { size: 17, "aria-hidden": true })}
            {label}
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs tabular-nums">
              {loading || error ? "–" : count}
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 sm:gap-3">
        {cards.map(({ label, value, Icon, color }) => (
          <div
            key={label}
            className={"min-w-0 rounded-2xl p-3 sm:p-5 " + color}
          >
            {createElement(Icon, { size: 21, "aria-hidden": true })}
            <p className="mt-2 text-xs font-medium sm:text-sm">{label}</p>
            <p className="mt-1 break-words text-xl font-bold tabular-nums sm:text-2xl">
              {loading || error ? "–" : value}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-[#986c84]">
        Beställningsvärden och fördelning för {year || "alla år"}, utifrån valda
        filter. Inte registrerade betalningar.
      </p>

      <section className={panel + " mt-5"}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="relative col-span-2 min-w-0 sm:col-span-1">
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-3 text-[#b68b9e]"
            />
            <input
              className={field + " pl-10"}
              aria-label="Sök commissions"
              placeholder="Sök efter en commission..."
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            className={field + " min-w-0"}
            aria-label="Filtrera år"
            value={year}
            onChange={(event) => {
              setYear(event.target.value);
              setPage(1);
            }}
          >
            <option value="">Alla år</option>
            {years.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <select
            className={field + " min-w-0"}
            aria-label="Sortera commissions"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Senaste först</option>
            <option value="oldest">Äldsta först</option>
            <option value="price-high">Högsta pris</option>
            <option value="price-low">Lägsta pris</option>
            <option value="name">Namn A–Ö</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Filtrera ansvarig"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="mr-1 text-sm font-semibold text-[#986c84]">
              Ansvarig
            </span>
            {["", ...commissionMakers].map((value) => (
              <button
                type="button"
                aria-pressed={maker === value}
                key={value}
                onClick={() => {
                  setMaker(value);
                  setPage(1);
                }}
                className={`rounded-full border border-[#FCD4DF] px-3 py-2 text-sm font-medium ${maker === value ? "bg-[#FCD4DF] text-[#86546e]" : "bg-white text-[#986c84] hover:bg-[#fef2f6]"}`}
              >
                {value || "Alla"}
              </button>
            ))}
          </div>
          {(query || maker || year) && (
            <button
              type="button"
              className="text-sm font-medium text-[#a75e81] underline"
              onClick={() => {
                setQuery("");
                setMaker("");
                setYear("");
                setPage(1);
              }}
            >
              Rensa filter
            </button>
          )}
        </div>
      </section>

      <div className="mb-3 mt-6 flex items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">
          {archived ? "Lagrade commissions" : "Pågående commissions"}
        </h2>
        {!loading && !error && (
          <span className="text-sm text-[#986c84]">
            {filtered.length}{" "}
            {filtered.length === 1 ? "beställning" : "beställningar"}
          </span>
        )}
      </div>
      {loading ? (
        <p role="status" className={panel}>
          Hämtar commissions…
        </p>
      ) : error ? (
        <div role="alert" className={panel}>
          <p>{error}</p>
          <button
            type="button"
            className={secondary + " mt-3"}
            onClick={refresh}
          >
            Försök igen
          </button>
        </div>
      ) : !visible.length ? (
        <div className={panel + " py-8 text-center"}>
          {archived ? (
            <Archive size={30} className="mx-auto mb-2 text-[#ae6b8c]" />
          ) : (
            <ClipboardList size={30} className="mx-auto mb-2 text-[#ae6b8c]" />
          )}
          <p className="font-semibold">
            {query || maker || year
              ? "Inga matchande commissions ♡"
              : archived
                ? "Inga lagrade commissions ännu ♡"
                : "Inga pågående commissions ♡"}
          </p>
          {!archived && !query && !maker && !year && (
            <button
              type="button"
              className={primary + " mt-4"}
              onClick={() => openForm()}
            >
              <Plus size={17} /> Ny commission
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((item) => (
              <CommissionCard
                key={item.id}
                item={item}
                busy={busy}
                onDetails={openDetails}
                onEdit={openForm}
                onArchive={(row) => openAction("archive", row)}
              />
            ))}
          </div>
          {pages > 1 && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FCD4DF] bg-white p-3 text-xs text-[#986c84]">
              <span>
                Visar {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, filtered.length)} av{" "}
                {filtered.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className={secondary + " !p-2"}
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                  aria-label="Föregående sida"
                >
                  <ChevronLeft size={16} />
                </button>
                <span>
                  {currentPage} / {pages}
                </span>
                <button
                  type="button"
                  className={secondary + " !p-2"}
                  disabled={currentPage === pages}
                  onClick={() => setPage(currentPage + 1)}
                  aria-label="Nästa sida"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {notice && (
        <p
          role="status"
          className="pointer-events-none fixed bottom-4 right-4 z-40 max-w-[calc(100vw-2rem)] rounded-xl border border-[#badbc7] bg-[#e2f1e7] p-3 text-sm text-[#426f58] shadow-lg"
        >
          {notice}
        </p>
      )}
      {dialog?.kind === "form" && (
        <CommissionFormDialog
          key={dialog.item?.id || "new"}
          item={dialog.item}
          onClose={() => setDialog(null)}
          onSave={(values) => save(values, dialog.item)}
        />
      )}
      {dialog?.kind === "detail" && (
        <CommissionDetailDialog
          item={dialog.item}
          onClose={() => setDialog(null)}
          onEdit={openForm}
          onAction={openAction}
        />
      )}
      {dialog?.kind === "action" && (
        <CommissionActionDialog
          key={dialog.action + dialog.item.id}
          item={dialog.item}
          action={dialog.action}
          onClose={() => setDialog(null)}
          onConfirm={() => confirmAction(dialog.action, dialog.item)}
        />
      )}
    </SalesLayout>
  );
}
