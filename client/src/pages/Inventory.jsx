// Lageröversikt med sökning, saldo, produktkort och redigering.
import { createElement, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Package,
  Plus,
  Search,
  ShoppingBag,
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
  deleteInventoryItem,
  getInventory,
  updateInventoryItem,
} from "../components/inventory/inventoryApi";
import {
  filterInventory,
  groupInventory,
  inventoryCategories,
  inventoryMakers,
  inventoryTotals,
  lowStockLimit,
} from "../components/inventory/inventoryUtils";

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Alla");
  const [maker, setMaker] = useState("Alla");
  const [stock, setStock] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [retry, setRetry] = useState(0);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    document.title = "Pawsisters – Inventory";
  }, []);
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

  // Räkna saldon på alla träffar innan produktkorten delas upp i sidor.
  const filtered = filterInventory(products, { query, category, maker, stock });
  const totals = inventoryTotals(filtered);
  const filteredGroups = groupInventory(filtered);
  const ordered = filteredGroups.flatMap((group) => group.products);
  const pages = Math.max(1, Math.ceil(ordered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const groups = groupInventory(
    ordered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
  );
  const countsByMaker = new Map(
    filteredGroups.map((group) => [group.maker, group.products.length]),
  );
  const categories = [
    "Alla",
    ...new Set([
      ...inventoryCategories,
      ...products.map((p) => p.category).filter(Boolean),
    ]),
  ];
  const makers = [
    "Alla",
    ...new Set([
      ...inventoryMakers,
      ...products.map((p) => p.maker).filter(Boolean),
    ]),
  ];
  const activeFilters =
    query.trim() || category !== "Alla" || maker !== "Alla" || stock !== "all";

  function clearFilters() {
    setQuery("");
    setCategory("Alla");
    setMaker("Alla");
    setStock("all");
    setPage(1);
  }

  async function handleDelete(product) {
    if (
      deleting ||
      !window.confirm(`Vill du ta bort "${product.name}" från inventeringen?`)
    )
      return;
    setDeleting(true);
    setNotice("");
    setMutationError("");
    try {
      await deleteInventoryItem(product.id);
      setProducts((previous) => previous.filter((p) => p.id !== product.id));
      setNotice("Produkten har tagits bort.");
    } catch {
      setMutationError("Kunde inte ta bort produkten.");
    } finally {
      setDeleting(false);
    }
  }

  // Uppdatera det redigerade kortet efter att servern har sparat ändringen.
  async function handleSave(id, values) {
    const result = await updateInventoryItem(id, values);
    if (!result.product) throw new Error("Missing product");
    setProducts((previous) =>
      previous.map((product) =>
        product.id === id ? { ...product, ...result.product } : product,
      ),
    );
    setNotice("Produkten har uppdaterats ♡");
    setMutationError("");
  }

  const cards = [
    {
      label: "Produkttyper",
      value: filtered.length,
      Icon: ShoppingBag,
      color: "bg-[#FCD4DF] text-[#9b416b]",
    },
    {
      label: "Totalt i lager",
      value: totals.quantity + " st",
      Icon: Package,
      color: "bg-[#eae1fa] text-[#76569f]",
    },
    {
      label: "Lagervärde",
      value: money(totals.ore / 100),
      Icon: Coins,
      color: "bg-[#fcebdc] text-[#99653d]",
    },
  ];

  return (
    <SalesLayout section="inventory">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventory ♡</h1>
          <p className="mt-2 text-sm text-[#986c84]">
            Håll koll på era produkter, priser och lagersaldo.
          </p>
        </div>
        <Link to="/add-new-item" className={primary}>
          <Plus size={18} /> Lägg till produkt
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {cards.map(({ label, value, Icon, color }, index) => (
          <div
            key={label}
            className={`rounded-2xl p-4 sm:p-5 ${color} ${index === 2 ? "col-span-2 sm:col-span-1" : ""}`}
          >
            {createElement(Icon, { size: 22, "aria-hidden": true })}
            <p className="mt-3 text-sm font-medium">{label}</p>
            <p className="mt-1 break-words text-xl font-bold tabular-nums sm:text-2xl">
              {loading || error ? "–" : value}
            </p>
            {index === 2 && (
              <p className="mt-1 text-xs">Försäljningspris × antal</p>
            )}
          </div>
        ))}
      </div>
      <section className={panel + " mt-6"}>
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
            {categories.map((value) => (
              <option key={value} value={value}>
                {value === "Alla" ? "Alla kategorier" : value}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrera lagersaldo"
            value={stock}
            onChange={(e) => {
              setStock(e.target.value);
              setPage(1);
            }}
            className={field}
          >
            <option value="all">Alla lagersaldon</option>
            <option value="available">I lager (över {lowStockLimit} st)</option>
            <option value="low">Få kvar (1–{lowStockLimit} st)</option>
            <option value="empty">Slut i lager</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-semibold text-[#986c84]">
            Maker
          </span>
          {makers.map((value) => (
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
          {activeFilters && (
            <button
              className="ml-auto text-sm font-medium text-[#a75e81] underline"
              onClick={clearFilters}
            >
              Rensa filter
            </button>
          )}
        </div>
      </section>
      {notice && (
        <p
          role="status"
          className="mt-4 rounded-xl bg-[#e2f1e7] p-3 text-sm font-medium text-[#426f58]"
        >
          {notice}
        </p>
      )}
      {mutationError && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800"
        >
          {mutationError}
        </p>
      )}
      <div className="mb-4 mt-7 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-[#86546e]">
          Produkter{" "}
          <span className="ml-1 text-sm font-medium text-[#986c84]">
            ({filtered.length})
          </span>
        </h2>
        {!loading && !error && totals.low > 0 && (
          <span className="rounded-full bg-[#fcebdc] px-3 py-1.5 text-xs font-semibold text-[#99653d]">
            {totals.low} med högst {lowStockLimit} st i lager
          </span>
        )}
      </div>
      {loading ? (
        <p role="status" className={panel}>
          Laddar inventering…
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
      ) : !groups.length ? (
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
          <div className="space-y-6">
            {groups.map((group) => (
              <section key={group.maker}>
                <div className="mb-3 flex items-center gap-2">
                  <MakerMark maker={group.maker} />
                  <span className="text-xs text-[#986c84]">
                    {countsByMaker.get(group.maker)} produkter
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {group.products.map((product) => (
                    <InventoryCard
                      key={product.id}
                      product={product}
                      onEdit={(p) => {
                        setEditing(p);
                        setNotice("");
                        setMutationError("");
                      }}
                      onDelete={handleDelete}
                      busy={deleting || Boolean(editing)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FCD4DF] bg-white p-3 text-xs text-[#986c84]">
            <span>
              Visar {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, ordered.length)} av{" "}
              {ordered.length} produkter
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
          onClose={() => setEditing(null)}
          onSave={handleSave}
        />
      )}
    </SalesLayout>
  );
}
