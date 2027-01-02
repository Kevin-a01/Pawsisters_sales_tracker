// Gemensam produktlista för aktiv försäljning och historik. archived styr vilka åtgärder som visas.
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Flower2,
  HeartHandshake,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { field, panel, secondary } from "./SalesLayout";
import {
  dateKey,
  filterSales,
  makers,
  methods,
  money,
  sumSales,
} from "./salesUtils";

const makerStyles = {
  T: { Icon: Sparkles, color: "bg-[#eae1fa] text-[#76569f]" },
  M: { Icon: Flower2, color: "bg-[#fcebdc] text-[#99653d]" },
  "T-M": { Icon: HeartHandshake, color: "bg-[#e2f1e7] text-[#507e66]" },
};

export default function SalesList({
  sales,
  onDelete,
  archived = false,
  loading = false,
  makerFilter,
  onMakerChange,
}) {
  const [query, setQuery] = useState("");
  // Aktiv försäljning behåller sitt lokala filter, lagring styr valet via URL:en.
  const [localMaker, setLocalMaker] = useState("");
  const maker = makerFilter ?? localMaker;
  const [payment, setPayment] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const dates = [
    ...new Set(
      sales
        .map((sale) => dateKey(sale.date ?? sale.created_at))
        .filter(Boolean),
    ),
  ]
    .sort()
    .reverse();
  // Filtrera före sidindelningen så att alla träffar går att hitta.
  const filtered = filterSales(sales, { query, maker, payment, date });
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  return (
    <section className={panel}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-[#86546e]">Sålda produkter</h2>
        <span className="rounded-full bg-[#FEF2F6] px-3 py-1 text-xs font-medium text-[#986c84]">
          {sales.length} totalt
        </span>
      </div>
      <div className="relative">
        <Search
          size={17}
          className="pointer-events-none absolute left-3 top-3 text-[#b68b9e]"
        />
        <input
          aria-label="Sök produkter"
          className={field + " pl-10"}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Sök bland produkter..."
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {["", ...makers].map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={maker === value}
            onClick={() => {
              if (onMakerChange) onMakerChange(value);
              else setLocalMaker(value);
              setPage(1);
            }}
            className={`rounded-full border border-[#FCD4DF] px-3 py-2 text-xs font-semibold ${maker === value ? "bg-[#FCD4DF] text-[#86546e]" : "bg-white text-[#986c84] hover:bg-[#FEF2F6]"}`}
          >
            {value || "Alla"}
          </button>
        ))}
        <select
          aria-label="Filtrera betalsätt"
          className={field + " min-w-32 flex-1"}
          value={payment}
          onChange={(e) => {
            setPayment(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Alla betalsätt</option>
          {methods.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        {archived && (
          <select
            aria-label="Filtrera datum"
            className={field + " min-w-32 flex-1"}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Alla dagar</option>
            {dates.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        )}
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl border border-[#f1dce6]">
        {loading ? (
          <p role="status" className="p-6 text-center text-sm text-[#986c84]">
            Laddar försäljningar…
          </p>
        ) : visible.length === 0 ? (
          <p className="p-6 text-center text-sm text-[#986c84]">
            Inga produkter hittades ♡
          </p>
        ) : (
          visible.map((sale, i) => {
            const { Icon, color } =
              makerStyles[sale.maker] ?? makerStyles["T-M"];
            const timestamp = sale.created_at
              ? new Date(sale.created_at)
              : null;
            const time =
              !archived && timestamp && !Number.isNaN(timestamp.getTime())
                ? timestamp.toLocaleTimeString("sv-SE", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "";
            return (
              <div
                key={sale.id ?? `${sale.product}-${i}`}
                className="flex items-center gap-3 border-b border-[#f4e8ee] p-3 last:border-b-0 sm:p-4"
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}
                >
                  <Icon size={19} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-[#79536b]">
                    {sale.product}
                  </p>
                  <p className="mt-1 text-xs text-[#986c84]">
                    {sale.payment} · {sale.maker}
                    {archived && sale.date
                      ? ` · ${dateKey(sale.date)}`
                      : time
                        ? ` · ${time}`
                        : ""}
                  </p>
                </div>
                <span className="whitespace-nowrap text-sm font-bold tabular-nums text-[#86546e]">
                  {money(Number(sale.price))}
                </span>
                {onDelete && (
                  <button
                    type="button"
                    aria-label={`Ta bort ${sale.product}`}
                    onClick={() => onDelete(sale)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#986c84] hover:bg-[#FEF2F6] hover:text-[#b73165]"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#986c84]">
        <span>
          Visar {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–
          {Math.min(currentPage * pageSize, filtered.length)} av{" "}
          {filtered.length}
        </span>
        <div className="flex items-center gap-2">
          <select
            aria-label="Produkter per sida"
            className="rounded-lg border border-[#edcada] p-2"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {[10, 20, 50].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          <button
            type="button"
            aria-label="Föregående sida"
            className={secondary + " p-2"}
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <span>
            {currentPage} / {pages}
          </span>
          <button
            type="button"
            aria-label="Nästa sida"
            className={secondary + " p-2"}
            disabled={currentPage === pages}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      {archived && (
        <div className="mt-4 rounded-xl bg-[#FEF2F6] p-3 text-sm">
          <p className="font-semibold">
            Filtrerad försäljning: {money(sumSales(filtered))}
          </p>
          <p className="mt-1 text-xs">
            30 % av filtrerad försäljning: {money(sumSales(filtered) * 0.3)}
          </p>
        </div>
      )}
    </section>
  );
}
