// Lagringens översikt. Varje konvent kan innehålla flera försäljningsdagar.
import { createElement, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Archive,
  CalendarHeart,
  ChevronRight,
  Heart,
  ShoppingBag,
} from "lucide-react";
import SalesLayout, {
  field,
  panel,
  secondary,
} from "../components/sales/SalesLayout";
import { salesRequest } from "../components/sales/salesApi";
import useArchiveMaker from "../components/sales/useArchiveMaker";
import {
  filterArchives,
  groupArchives,
  makers,
  makerTotal,
  money,
  sumSales,
} from "../components/sales/salesUtils";

export default function SalesArchive() {
  const { year: initialYear } = useParams();
  const [archives, setArchives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [year, setYear] = useState(initialYear || "");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("new");
  const { maker, setMaker, makerQuery } = useArchiveMaker();
  useEffect(() => {
    document.title = "Pawsisters – Lagring";
  }, []);
  useEffect(() => {
    setYear(initialYear || "");
  }, [initialYear]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    salesRequest("/stored_products")
      .then((rows) => {
        if (!cancelled) setArchives(groupArchives(rows));
      })
      .catch(() => {
        if (!cancelled) setError("Kunde inte hämta sparade försäljningar.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [retry]);

  const years = [
    ...new Set(archives.map((a) => a.date.slice(0, 4)).filter(Boolean)),
  ]
    .sort()
    .reverse();
  if (initialYear && !years.includes(initialYear)) years.push(initialYear);
  // År, sökning, maker och sortering styr både konventskorten och summeringarna.
  const visible = filterArchives(archives, {
    year,
    query: search,
    maker,
    sort,
  });
  const totalLabel = maker ? "Försäljning · " + maker : "Total försäljning";
  const allSales = visible.flatMap((a) => a.sales);
  const cards = [
    {
      label: totalLabel,
      value: money(sumSales(allSales)),
      Icon: Heart,
      color: "bg-[#FCD4DF] text-[#9b416b]",
    },
    {
      label: "Sparade konvent",
      value: visible.length,
      Icon: Archive,
      color: "bg-[#eae1fa] text-[#76569f]",
    },
    {
      label: "Sålda produkter",
      value: allSales.length,
      Icon: ShoppingBag,
      color: "bg-[#fcebdc] text-[#99653d]",
    },
  ];

  return (
    <SalesLayout section="archive">
      <h1 className="text-3xl font-bold tracking-tight">
        Tidigare försäljningar ♡
      </h1>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {cards.map(({ label, value, Icon, color }, i) => (
          <div
            key={label}
            className={`rounded-2xl p-4 sm:p-5 ${color} ${i === 0 ? "col-span-2 sm:col-span-1" : ""}`}
          >
            {createElement(Icon, { size: 22 })}
            <p className="mt-3 text-sm font-medium">{label}</p>
            <p className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">
              {loading ? "…" : value}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        <input
          aria-label="Sök konvent"
          className={field + " col-span-2 sm:min-w-64 sm:flex-1"}
          placeholder="Sök efter ett tidigare konvent..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Filtrera år"
          className={field + " min-w-0 sm:w-auto sm:flex-none"}
          value={year}
          onChange={(e) => setYear(e.target.value)}
        >
          <option value="">Alla år</option>
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
        <select
          aria-label="Filtrera maker"
          className={field + " min-w-0 sm:w-auto sm:flex-none"}
          value={maker}
          onChange={(e) => setMaker(e.target.value)}
        >
          <option value="">Alla makers</option>
          {makers.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <select
          aria-label="Sortera konvent"
          className={field + " col-span-2 min-w-0 sm:w-auto sm:flex-none"}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="new">Senaste först</option>
          <option value="old">Äldsta först</option>
          <option value="total">Högst försäljning</option>
        </select>
      </div>
      {maker && (
        <p className="mt-3 text-xs text-[#986c84]" role="status">
          Visar försäljningar registrerade på {maker}. Gemensam försäljning
          visas under T-M.
        </p>
      )}
      <h2 className="mb-4 mt-7 text-xl font-bold text-[#86546e]">
        Sparade försäljningar
      </h2>
      {loading ? (
        <p role="status" className={panel}>
          Laddar historik…
        </p>
      ) : error ? (
        <div role="alert" className={panel}>
          <p>{error}</p>
          <button
            className={secondary + " mt-3"}
            onClick={() => setRetry((n) => n + 1)}
          >
            Försök igen
          </button>
        </div>
      ) : visible.length === 0 ? (
        <p className={panel + " text-center text-[#986c84]"}>
          Inga sparade försäljningar hittades ♡
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((a) => (
            <Link
              key={a.id}
              to={`/sales-details/${a.id}${makerQuery}`}
              className={
                panel + " block transition-colors hover:border-[#d99ab8]"
              }
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FCD4DF] text-[#a75e81]">
                  <CalendarHeart size={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-bold text-[#79536b]">
                    {a.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#986c84]">
                    {a.date}
                    {a.endDate && a.endDate !== a.date
                      ? " – " + a.endDate
                      : ""}{" "}
                    · {a.sales.length} produkter
                  </p>
                </div>
                <ChevronRight className="shrink-0 text-[#b4879e]" size={18} />
              </div>
              <div className="mt-4 rounded-2xl bg-[#FEF2F6] p-4">
                <p className="text-xs text-[#986c84]">{totalLabel}</p>
                <p className="mt-1 text-2xl font-bold text-[#86546e]">
                  {money(sumSales(a.sales))}
                </p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#eae1fa] p-3 text-[#76569f]">
                  <p className="text-xs">T </p>
                  <p className="mt-1 font-semibold">
                    {money(makerTotal(a.sales, "T"))}
                  </p>
                </div>
                <div className="rounded-xl bg-[#fcebdc] p-3 text-[#99653d]">
                  <p className="text-xs">M </p>
                  <p className="mt-1 font-semibold">
                    {money(makerTotal(a.sales, "M"))}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </SalesLayout>
  );
}
