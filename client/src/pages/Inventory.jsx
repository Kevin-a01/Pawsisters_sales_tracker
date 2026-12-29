// Lageröversikt med sökning, sortering, snabbjustering och redigering.
import { createElement, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Coins,
  LayoutGrid,
  Layers3,
  List,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  PackageX,
  Target,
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
import InventoryGroupCard from "../components/inventory/InventoryGroupCard";
import InventoryGroupDetail from "../components/inventory/InventoryGroupDetail";
import InventoryGroupDialog from "../components/inventory/InventoryGroupDialog";
import InventoryProductDetail from "../components/inventory/InventoryProductDetail";
import {
  adjustInventoryStock,
  getInventoryGroups,
  createInventoryGroup,
  renameInventoryGroup,
  deleteInventoryGroup,
  deleteInventoryItem,
  getInventory,
  updateInventoryItem,
} from "../components/inventory/inventoryApi";
import {
  filterInventory,
  inventoryCategories,
  inventoryEntries,
  inventoryMakers,
  inventoryTotals,
  inventoryStatusCounts,
  totalRemainingToMake,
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
      className={`min-w-0 rounded-2xl border p-3 text-left sm:p-4 ${color} ${selected ? "border-[#bd6390] ring-2 ring-[#bd6390]/30" : "border-transparent"} ${onClick ? "transition hover:border-[#bd6390] disabled:opacity-70 cursor-pointer" : ""}`}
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
  const [params, setParams] = useSearchParams();
  const activeGroupId = params.get("group");
  const activeItemId = params.get("item");
  const [variantGroups, setVariantGroups] = useState([]);
  const [groupsError, setGroupsError] = useState(false);
  const [groupDialog, setGroupDialog] = useState(null);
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
    setGroupsError(false);
    // Hämta grupper separat: gamla lagerfunktioner fungerar även innan migrering.
    Promise.allSettled([getInventory(), getInventoryGroups()]).then(
      ([inventory, groups]) => {
        if (cancelled) return;
        if (inventory.status === "fulfilled") setProducts(inventory.value);
        else setError("Kunde inte hämta inventeringen.");
        if (groups.status === "fulfilled") setVariantGroups(groups.value);
        else {
          setVariantGroups([]);
          setGroupsError(true);
        }
        setLoading(false);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [retry]);

  // Lagerstatuskorten räknar inom sökning, kategori och maker, men inte valt saldofilter.
  // Därmed kan man växla mellan Få kvar och Slutsålda utan att antalen försvinner.
  const groupMap = new Map(
    variantGroups.map((group) => [String(group.id), group]),
  );
  const withGroupNames = products.map((product) => ({
    ...product,
    groupName: groupMap.get(String(product.group_id))?.name,
  }));
  const scoped = filterInventory(withGroupNames, { query, category, maker });
  const totals = inventoryTotals(scoped);
  const counts = inventoryStatusCounts(scoped);
  const filtered = filterInventory(scoped, { stock });
  // Gruppera före sidindelning så att en hel serie alltid tar en enda plats.
  const ordered = inventoryEntries(
    withGroupNames,
    variantGroups,
    filtered,
    sort,
    (group) =>
      maker === "Alla" &&
      category === "Alla" &&
      stock === "all" &&
      group.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(ordered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = ordered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const groups =
    sort === "maker"
      ? [...new Set(visible.map((entry) => entry.maker || "Okänd"))].map(
          (value) => ({
            maker: value,
            entries: visible.filter(
              (entry) => (entry.maker || "Okänd") === value,
            ),
          }),
        )
      : [{ maker: null, entries: visible }];
  const activeGroup = groupMap.get(activeGroupId);
  const activeProduct = products.find((p) => String(p.id) === activeItemId);
  const productGroup = groupMap.get(String(activeProduct?.group_id));
  const goalsAvailable =
    !products.length || products.some((p) => Object.hasOwn(p, "stock_goal"));
  const activeMembers = activeGroup
    ? products.filter((p) => String(p.group_id) === activeGroupId)
    : [];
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
      if (activeItemId === String(product.id))
        setParams(productGroup ? { group: String(productGroup.id) } : {});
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

  // Spara bara målet, aldrig saldot. Befintliga försäljningar kan fortsätta som vanligt.
  async function handleSaveGoal(id, goal, expectedStockGoal) {
    if (!beginMutation()) throw new Error("Busy");
    try {
      const result = await updateInventoryItem(id, {
        stock_goal: goal,
        expectedStockGoal,
      });
      replaceProduct(id, result);
      setNotice(
        goal === null
          ? "Målet har tagits bort."
          : "Tillverkningsmålet har sparats ♡",
      );
    } finally {
      finishMutation();
    }
  }

  function openEdit(product) {
    setEditing(product);
    setNotice("");
    setMutationError("");
  }

  // Gruppering påverkar bara group_id, aldrig pris, bild eller lagersaldo.
  async function saveGroup(name) {
    if (!beginMutation()) throw new Error("Busy");
    try {
      if (groupDialog.group) {
        const { group } = await renameInventoryGroup(
          groupDialog.group.id,
          name,
        );
        setVariantGroups((previous) =>
          previous.map((item) => (item.id === group.id ? group : item)),
        );
        setNotice("Gruppnamnet har uppdaterats.");
      } else {
        const { group, product } = await createInventoryGroup(
          name,
          groupDialog.product?.id ?? null,
        );
        setVariantGroups((previous) => [...previous, group]);
        if (product) replaceProduct(product.id, { product });
        setParams({ group: String(group.id) });
        setNotice("Produktgruppen har skapats ♡");
      }
    } finally {
      finishMutation();
    }
  }

  async function attachProduct(product) {
    if (!beginMutation()) return false;
    try {
      const result = await updateInventoryItem(product.id, {
        group_id: activeGroup.id,
        expectedGroupId: null,
      });
      replaceProduct(product.id, result);
      setNotice("Produkten har lagts till i gruppen.");
      return true;
    } catch {
      setMutationError(
        "Kunde inte lägga till produkten. Uppdatera lagret och försök igen.",
      );
      return false;
    } finally {
      finishMutation();
    }
  }

  async function removeGroup() {
    if (
      !window.confirm(
        `Ta bort gruppen "${activeGroup.name}"? Alla dess produkter behålls som fristående produkter.`,
      ) ||
      !beginMutation()
    )
      return;
    try {
      await deleteInventoryGroup(activeGroup.id);
      setVariantGroups((previous) =>
        previous.filter((group) => group.id !== activeGroup.id),
      );
      setProducts((previous) =>
        previous.map((p) =>
          String(p.group_id) === activeGroupId ? { ...p, group_id: null } : p,
        ),
      );
      setParams({});
      setNotice("Gruppen har tagits bort. Produkterna finns kvar.");
    } catch {
      setMutationError("Kunde inte ta bort gruppen. Uppdatera lagret.");
    } finally {
      finishMutation();
    }
  }

  const dialogs = (
    <>
      {editing && (
        <InventoryEditDialog
          key={editing.id}
          product={editing}
          makers={makers}
          variantGroups={variantGroups}
          groupsAvailable={!groupsError && !loading}
          onClose={() => setEditing(null)}
          onSave={handleSave}
        />
      )}
      {groupDialog && (
        <InventoryGroupDialog
          group={groupDialog.group}
          product={groupDialog.product}
          onClose={() => setGroupDialog(null)}
          onSave={saveGroup}
        />
      )}
    </>
  );
  const feedback = (
    <>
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
          className="my-3 rounded-xl bg-red-50 p-3 text-sm text-red-800"
        >
          {mutationError}
        </p>
      )}
    </>
  );

  // Varje enskild produkt har en egen URL och samma behöriga lagerfunktioner.
  if (activeItemId)
    return (
      <SalesLayout section="inventory">
        {loading ? (
          <p role="status" className={panel}>
            Laddar produkt…
          </p>
        ) : error || !activeProduct ? (
          <div role="alert" className={panel}>
            <p>{error || "Produkten finns inte längre."}</p>
            <Link to="/inventory" className={secondary + " mt-3"}>
              Tillbaka till Inventory
            </Link>
            <button
              type="button"
              className={secondary + " mt-3 ml-2"}
              onClick={refresh}
            >
              Uppdatera
            </button>
          </div>
        ) : (
          <>
            {feedback}
            <InventoryProductDetail
              key={activeProduct.id + ":" + (activeProduct.stock_goal ?? "")}
              product={activeProduct}
              group={productGroup}
              busy={busy || Boolean(editing) || Boolean(groupDialog)}
              onEdit={openEdit}
              onDelete={handleDelete}
              onAdjust={handleAdjust}
              onSaveGoal={handleSaveGoal}
            />
          </>
        )}
        {dialogs}
      </SalesLayout>
    );

  // En egen detaljvy för gruppen, med URL som kan laddas om efter en ny variant.
  if (activeGroupId)
    return (
      <SalesLayout section="inventory">
        {loading ? (
          <p role="status" className={panel}>
            Laddar produktgruppen…
          </p>
        ) : error || groupsError || !activeGroup ? (
          <div role="alert" className={panel}>
            <p>
              {error ||
                (groupsError
                  ? "Produktgrupper kunde inte hämtas."
                  : "Produktgruppen finns inte längre.")}
            </p>
            <Link to="/inventory" className={secondary + " mt-3"}>
              Tillbaka till Inventory
            </Link>
            <button
              type="button"
              className={secondary + " mt-3 ml-2"}
              onClick={refresh}
            >
              Uppdatera
            </button>
          </div>
        ) : (
          <>
            {feedback}
            <InventoryGroupDetail
              key={activeGroupId}
              group={activeGroup}
              members={activeMembers}
              available={products.filter((p) => p.group_id == null)}
              busy={busy || Boolean(editing) || Boolean(groupDialog)}
              onAttach={attachProduct}
              onRename={() => setGroupDialog({ group: activeGroup })}
              onRemoveGroup={removeGroup}
              onEdit={openEdit}
              onDelete={handleDelete}
              onAdjust={handleAdjust}
              view={view}
              onChangeView={setView}
            />
          </>
        )}
        {dialogs}
      </SalesLayout>
    );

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
    {
      label: "Kvar att tillverka",
      value: goalsAvailable ? totalRemainingToMake(scoped) + " st" : "–",
      Icon: Target,
      color: "bg-[#f4e3ef] text-[#86546e]",
      detail: goalsAvailable ? "Utifrån era lagermål" : "Kräver databaskolumn",
      selected: stock === "goal",
      onClick: goalsAvailable
        ? () => changeStock(stock === "goal" ? "all" : "goal")
        : undefined,
    },
  ];

  return (
    <SalesLayout section="inventory">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventering ♡</h1>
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
          <button
            type="button"
            className={secondary}
            disabled={loading || busy || groupsError || Boolean(error)}
            onClick={() => setGroupDialog({})}
          >
            <Layers3 size={17} /> Ny grupp
          </button>
          <Link to="/add-new-item" className={primary}>
            <Plus size={18} /> Lägg till produkt
          </Link>
        </div>
      </div>
      {groupsError && !loading && (
        <p
          role="status"
          className="mb-3 rounded-xl bg-[#fcebdc] p-3 text-sm text-[#89532d]"
        >
          Produktgrupper är inte tillgängliga. Kontrollera att
          databasmigreringen är körd. Fristående produkter fungerar som vanligt.
        </p>
      )}
      {scopedFilters && (
        <p className="mb-2 text-xs text-[#986c84]">
          Översikten gäller vald sökning, kategori och maker.
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6 sm:gap-3">
        {cards.map((card) => (
          <StockTile
            key={card.label}
            {...card}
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
              <option key={value} value={value}>
                {value}
                {!inventoryCategories.includes(value) ? " (tidigare)" : ""}
              </option>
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
            {goalsAvailable && <option value="goal">Kvar att tillverka</option>}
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
      {feedback}
      <div className="mb-3 mt-6 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-[#86546e]">
          Produkter{" "}
          <span className="text-sm font-medium text-[#986c84]">
            ({ordered.length}
            {ordered.length !== filtered.length
              ? " kort · " + filtered.length + " produkter"
              : ""}
            )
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
                        ordered.filter(
                          (entry) => (entry.maker || "Okänd") === group.maker,
                        ).length
                      }{" "}
                      kort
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
                  {group.entries.map((entry) =>
                    entry.group ? (
                      <InventoryGroupCard
                        key={entry.key}
                        entry={entry}
                        compact={view === "list"}
                      />
                    ) : (
                      <InventoryCard
                        key={entry.key}
                        product={entry.product}
                        compact={view === "list"}
                        onEdit={openEdit}
                        onDelete={handleDelete}
                        onAdjust={handleAdjust}
                        onGroup={
                          !groupsError && !entry.product.group_id
                            ? (product) => setGroupDialog({ product })
                            : undefined
                        }
                        busy={busy || Boolean(editing) || Boolean(groupDialog)}
                      />
                    ),
                  )}
                </div>
              </section>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FCD4DF] bg-white p-3 text-xs text-[#986c84]">
            <span>
              Visar {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, ordered.length)} av{" "}
              {ordered.length} kort
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Kort per sida"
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
      {dialogs}
    </SalesLayout>
  );
}
