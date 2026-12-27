// Lageröversikt med sökning, sortering, snabbjustering och redigering.
import { createElement, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Coins,
  LayoutGrid,
  List,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  PackageX,
} from "lucide-react";
import SalesLayout, {
  field,
  panel,
  primary,
  secondary,
} from "../components/sales/SalesLayout";
import { money } from "../components/sales/salesUtils";
import InventoryCard, {
  MakerMark,
} from "../components/inventory/InventoryCard";
import InventoryEditDialog from "../components/inventory/InventoryEditDialog";
import {
  adjustInventoryStock,
  deleteInventoryItem,
  getInventory,
  updateInventoryItem,
} from "../components/inventory/inventoryApi";
import {
  filterInventory,
  inventoryCategories,
  inventoryMakers,
  inventoryTotals,
  inventoryStatusCounts,
  sortInventory,
  lowStockLimit,
} from "../components/inventory/inventoryUtils";

const sorts = [
  ["maker", "Maker · namn"],
  ["name", "Namn A–Ö"],
  ["name-desc", "Namn Ö–A"],
  ["price-low", "Lägsta pris"],
  ["price-high", "Högsta pris"],
  ["stock-low", "Minst i lager"],
  ["stock-high", "Mest i lager"],
  ["newest", "Senast tillagda (ID)"],
];

// Kom ihåg enbart vy och sortering. Lagerdata hämtas alltid från API:et.
function savedPreference(key, allowed, fallback) {
  try {
    const value = localStorage.getItem("inventory:" + key);
    return allowed.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function StockTile({
  label,
  value,
  Icon,
  color,
  selected,
  onClick,
  detail,
  loading,
  wide,
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      {...(onClick
        ? {
            type: "button",
            onClick,
            "aria-pressed": selected,
            disabled: loading,
          }
        : {})}
      className={`min-w-0 rounded-2xl border p-3 text-left sm:p-4 ${wide ? "col-span-3" : "col-span-2"} sm:col-span-1 ${color} ${selected ? "border-[#bd6390] ring-2 ring-[#bd6390]/30" : "border-transparent"} ${onClick ? "transition hover:border-[#bd6390] disabled:opacity-70 cursor-pointer" : ""}`}
    >
      <div className="flex items-center justify-between gap-1">
        {createElement(Icon, { size: 19, "aria-hidden": true })}
        {onClick && <ChevronRight size={14} aria-hidden="true" />}
      </div>
      <p className="mt-2 text-xs font-medium sm:text-sm">{label}</p>
      <p className="mt-1 break-words text-lg font-bold tabular-nums sm:text-2xl">
        {loading ? "–" : value}
      </p>
      {detail && <p className="mt-1 text-[11px] leading-snug">{detail}</p>}
    </Tag>
  );
}

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Alla");
  const [maker, setMaker] = useState("Alla");
  const [stock, setStock] = useState("all");
  const [view, setView] = useState(() =>
    savedPreference("view", ["cards", "list"], "cards"),
  );
  const [sort, setSort] = useState(() =>
    savedPreference(
      "sort",
      sorts.map(([value]) => value),
      "maker",
    ),
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [retry, setRetry] = useState(0);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const mutationLock = useRef(false);

  useEffect(() => {
    document.title = "Pawsisters – Inventory";
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("inventory:view", view);
      localStorage.setItem("inventory:sort", sort);
    } catch {
      /* Vyn fungerar även när lokal lagring inte är tillgänglig. */
    }
  }, [view, sort]);

  // Bekräftelsen visas som en kort toast, utan att förflytta produktkorten.
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timeout);
  }, [notice]);

  // En uppdatering hämtar hela lagret. Gamla anrop får inte skriva över nya svar.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    getInventory()
      .then((data) => {
        if (!cancelled) setProducts(data);
      })
      .catch(() => {
        if (!cancelled) setError("Kunde inte hämta inventeringen.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [retry]);

  // Lagerstatuskorten räknar inom sökning, kategori och maker, men inte valt saldofilter.
  // Därmed kan man växla mellan Få kvar och Slutsålda utan att antalen försvinner.
  const scoped = filterInventory(products, { query, category, maker });
  const totals = inventoryTotals(scoped);
  const counts = inventoryStatusCounts(scoped);
  const filtered = filterInventory(scoped, { stock });
  const ordered = sortInventory(filtered, sort);
  const pages = Math.max(1, Math.ceil(ordered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = ordered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const groups =
    sort === "maker"
      ? [...new Set(visible.map((product) => product.maker || "Okänd"))].map(
          (value) => ({
            maker: value,
            products: visible.filter(
              (product) => (product.maker || "Okänd") === value,
            ),
          }),
        )
      : [{ maker: null, products: visible }];
  const categories = [
    ...new Set([
      ...inventoryCategories,
      ...products.map((p) => p.category).filter(Boolean),
    ]),
  ];
  const makers = [
    ...new Set([
      ...inventoryMakers,
      ...products.map((p) => p.maker).filter(Boolean),
    ]),
  ];
  const scopedFilters = query.trim() || category !== "Alla" || maker !== "Alla";
  const activeFilters = scopedFilters || stock !== "all";

  function changeStock(value) {
    setStock(value);
    setPage(1);
  }
  function clearFilters() {
    setQuery("");
    setCategory("Alla");
    setMaker("Alla");
    changeStock("all");
  }
  function refresh() {
    setLoading(true);
    setNotice("");
    setMutationError("");
    setRetry((previous) => previous + 1);
  }

  // UI visar bekräftat saldo från servern. En mutation i taget förhindrar dubbla klick.
  function beginMutation() {
    if (mutationLock.current || loading) return false;
    mutationLock.current = true;
    setBusy(true);
    setNotice("");
    setMutationError("");
    return true;
  }
  function finishMutation() {
    mutationLock.current = false;
    setBusy(false);
  }
  function replaceProduct(id, result) {
    if (!result.product) throw new Error("Missing product");
    setProducts((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, ...result.product } : item,
      ),
    );
  }
  async function handleAdjust(product, delta) {
    if (!beginMutation()) return;
    try {
      const result = await adjustInventoryStock(product.id, delta);
      replaceProduct(product.id, result);
      setNotice(`${product.name}: ${result.product.quantity} st i lager`);
    } catch {
      setMutationError(
        "Saldot kunde inte bekräftas. Uppdatera lagret innan du försöker igen.",
      );
    } finally {
      finishMutation();
    }
  }

  async function handleDelete(product) {
    if (
      busy ||
      loading ||
      !window.confirm(
        `Vill du ta bort "${product.name}" från inventeringen?`,
      ) ||
      !beginMutation()
    )
      return;
    try {
      await deleteInventoryItem(product.id);
      setProducts((previous) =>
        previous.filter((item) => item.id !== product.id),
      );
      setNotice("Produkten har tagits bort.");
    } catch {
      setMutationError("Kunde inte ta bort produkten.");
    } finally {
      finishMutation();
    }
  }

  async function handleSave(id, values) {
    if (!beginMutation()) throw new Error("Busy");
    try {
      const result = await updateInventoryItem(id, values);
      replaceProduct(id, result);
      setNotice("Produkten har uppdaterats ♡");
    } finally {
      finishMutation();
    }
  }

  const cards = [
    {
      label: "Produkttyper",
      value: scoped.length,
      Icon: ShoppingBag,
      color: "bg-[#FCD4DF] text-[#803b5b]",
      selected: stock === "all",
      onClick: () => changeStock("all"),
    },
    {
      label: "Totalt i lager",
      value: totals.quantity + " st",
      Icon: Package,
      color: "bg-[#eae1fa] text-[#644589]",
    },
    {
      label: "Lagervärde",
      value: money(totals.ore / 100),
      Icon: Coins,
      color: "bg-[#e2f1e7] text-[#426f58]",
      detail: "Försäljningspris × antal",
    },
    {
      label: "Få kvar",
      value: counts.low,
      Icon: AlertCircle,
      color: "bg-[#fcebdc] text-[#89532d]",
      detail: "1–" + lowStockLimit + " st",
      selected: stock === "low",
      onClick: () => changeStock(stock === "low" ? "all" : "low"),
    },
    {
      label: "Slutsålda",
      value: counts.empty,
      Icon: PackageX,
      color: "bg-[#fbe6ec] text-[#963d62]",
      detail: "0 st",
      selected: stock === "empty",
      onClick: () => changeStock(stock === "empty" ? "all" : "empty"),
    },
  ];

  return (
    <SalesLayout section="inventory">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventory ♡</h1>
          <p className="mt-2 text-sm text-[#986c84]">
            Produkter, priser och lagersaldo.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={secondary}
            disabled={loading || busy || Boolean(editing)}
            onClick={refresh}
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />{" "}
            Uppdatera
          </button>
          <Link to="/add-new-item" className={primary}>
            <Plus size={18} /> Lägg till produkt
          </Link>
        </div>
      </div>
      {scopedFilters && (
        <p className="mb-2 text-xs text-[#986c84]">
          Översikten gäller vald sökning, kategori och maker.
        </p>
      )}
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-3 lg:grid-cols-5 sm:gap-3">
        {cards.map((card, index) => (
          <StockTile
            key={card.label}
            {...card}
            wide={index < 2}
            loading={loading || Boolean(error)}
          />
        ))}
      </div>

      {/* Alla filter och vyval samlas på samma ställe. */}
      <section className={panel + " mt-5"}>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 text-[#b68b9e]"
              size={17}
            />
            <input
              aria-label="Sök lagerprodukter"
              placeholder="Sök efter produkt..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              className={field + " pl-10"}
            />
          </div>
          <select
            aria-label="Filtrera kategori"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className={field}
          >
            <option value="Alla">Alla kategorier</option>
            {categories.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <select
            aria-label="Filtrera lagersaldo"
            value={stock}
            onChange={(e) => changeStock(e.target.value)}
            className={field}
          >
            <option value="all">Alla lagersaldon</option>
            <option value="available">I lager (över {lowStockLimit} st)</option>
            <option value="low">Få kvar (1–{lowStockLimit} st)</option>
            <option value="empty">Slut i lager</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-semibold text-[#986c84]">
              Maker
            </span>
            {["Alla", ...makers].map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={maker === value}
                onClick={() => {
                  setMaker(value);
                  setPage(1);
                }}
                className={`rounded-full border border-[#FCD4DF] px-3 py-2 text-sm font-medium ${maker === value ? "bg-[#FCD4DF] text-[#86546e]" : "bg-white text-[#986c84] hover:bg-[#FEF2F6]"}`}
              >
                {value}
              </button>
            ))}
          </div>
          {activeFilters && (
            <button
              className="text-sm font-medium text-[#a75e81] underline"
              onClick={clearFilters}
            >
              Rensa filter
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#f4e8ee] pt-3">
          <label className="flex flex-wrap items-center gap-2 text-sm font-medium">
            Sortera
            <select
              aria-label="Sortera produkter"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#edcada] bg-white px-3 py-2"
            >
              {sorts.map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <div
            role="group"
            aria-label="Produktvy"
            className="flex rounded-xl bg-[#fef2f6] p-1"
          >
            {[
              ["cards", "Kort", LayoutGrid],
              ["list", "Lista", List],
            ].map(([value, label, Icon]) => (
              <button
                type="button"
                key={value}
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ${view === value ? "bg-[#fcd4df] text-[#86546e]" : "hover:bg-white"}`}
              >
                {createElement(Icon, { size: 16, "aria-hidden": true })} {label}
              </button>
            ))}
          </div>
        </div>
      </section>
      {notice && (
        <p
          role="status"
          className="pointer-events-none fixed bottom-4 right-4 z-40 max-w-[calc(100vw-2rem)] rounded-xl border border-[#badbc7] bg-[#e2f1e7] p-3 text-sm text-[#426f58] shadow-lg"
        >
          {notice}
        </p>
      )}
      {mutationError && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800"
        >
          {mutationError}
        </p>
      )}
      <div className="mb-3 mt-6 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-[#86546e]">
          Produkter{" "}
          <span className="text-sm font-medium text-[#986c84]">
            ({filtered.length})
          </span>
        </h2>
      </div>

      {loading ? (
        <p role="status" className={panel}>
          Laddar inventering…
        </p>
      ) : error ? (
        <div role="alert" className={panel}>
          <p>{error}</p>
          <button className={secondary + " mt-3"} onClick={refresh}>
            Försök igen
          </button>
        </div>
      ) : !visible.length ? (
        <div className={panel + " text-center"}>
          <Package className="mx-auto mb-2 text-[#ae6b8c]" size={29} />
          <p className="font-semibold">Inga produkter hittades ♡</p>
          {activeFilters && (
            <button className={secondary + " mt-3"} onClick={clearFilters}>
              Rensa filter
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-5">
            {groups.map((group) => (
              <section key={group.maker ?? "all"}>
                {group.maker && (
                  <div className="mb-2 flex items-center gap-2">
                    <MakerMark maker={group.maker} />
                    <span className="text-xs text-[#986c84]">
                      {
                        filtered.filter(
                          (p) => (p.maker || "Okänd") === group.maker,
                        ).length
                      }{" "}
                      produkter
                    </span>
                  </div>
                )}
                <div
                  className={
                    view === "list"
                      ? "grid gap-2"
                      : "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
                  }
                >
                  {group.products.map((product) => (
                    <InventoryCard
                      key={product.id}
                      product={product}
                      compact={view === "list"}
                      onEdit={(p) => {
                        setEditing(p);
                        setNotice("");
                        setMutationError("");
                      }}
                      onDelete={handleDelete}
                      onAdjust={handleAdjust}
                      busy={busy || Boolean(editing)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FCD4DF] bg-white p-3 text-xs text-[#986c84]">
            <span>
              Visar {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, ordered.length)} av{" "}
              {ordered.length} produkter
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Produkter per sida"
                className="rounded-lg border border-[#edcada] p-2"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                {[12, 24, 48].map((n) => (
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
        </>
      )}
      {editing && (
        <InventoryEditDialog
          key={editing.id}
          product={editing}
          categories={categories}
          makers={makers}
          onClose={() => setEditing(null)}
          onSave={handleSave}
        />
      )}
    </SalesLayout>
  );
}
