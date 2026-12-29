// Detaljvyn visar varje variant med sitt eget pris, maker, foto och lagersaldo.
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Layers3,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { field, panel, primary, secondary } from "../sales/SalesLayout";
import { money } from "../sales/salesUtils";
import InventoryCard from "./InventoryCard";
import {
  inventoryStatusCounts,
  inventoryTotals,
  totalRemainingToMake,
  sortInventory,
} from "./inventoryUtils";

export default function InventoryGroupDetail({
  group,
  members,
  available,
  busy,
  onAttach,
  onRename,
  onRemoveGroup,
  onEdit,
  onDelete,
  onAdjust,
  view,
  onChangeView,
}) {
  const [query, setQuery] = useState("");
  const [attach, setAttach] = useState("");
  const totals = inventoryTotals(members);
  const counts = inventoryStatusCounts(members);
  const visible = sortInventory(
    members.filter((p) =>
      p.name.toLowerCase().includes(query.trim().toLowerCase()),
    ),
    "name",
  );
  const first = members[0];
  return (
    <>
      <Link to="/inventory" className={secondary + " mb-5"}>
        <ArrowLeft size={17} /> Tillbaka till Inventering
      </Link>
      <section className={panel + " mb-5"}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FCD4DF] text-[#a75e81]">
              <Layers3 size={27} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#986c84]">
                Produktgrupp
              </p>
              <h1 className="break-words text-2xl font-bold text-[#86546e]">
                {group.name} ♡
              </h1>
              <p className="mt-1 text-sm text-[#986c84]">
                {members.length}{" "}
                {members.length === 1 ? "variant" : "varianter"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onRename}
              disabled={busy}
              className={secondary}
              aria-label="Byt gruppnamn"
            >
              <Pencil size={16} /> Byt namn
            </button>
            <Link
              to={"/add-new-item?group=" + encodeURIComponent(group.id)}
              state={
                first
                  ? {
                      category: first.category,
                      maker: first.maker,
                      price: first.price,
                    }
                  : undefined
              }
              className={primary}
            >
              <Plus size={18} /> Lägg till variant
            </Link>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {[
            [
              "Totalt i lager",
              totals.quantity + " st",
              "bg-[#e2f1e7] text-[#426f58]",
            ],
            [
              "Lagervärde",
              money(totals.ore / 100),
              "bg-[#eae1fa] text-[#644589]",
            ],
            ["Få kvar", counts.low, "bg-[#fcebdc] text-[#89532d]"],
            ["Slutsålda", counts.empty, "bg-[#fbe6ec] text-[#963d62]"],
            [
              "Kvar att tillverka",
              members.some((p) => Object.hasOwn(p, "stock_goal"))
                ? totalRemainingToMake(members) + " st"
                : "–",
              "bg-[#f4e3ef] text-[#86546e]",
            ],
          ].map(([label, value, color]) => (
            <div key={label} className={"min-w-0 rounded-xl p-3 " + color}>
              <p className="text-xs font-medium">{label}</p>
              <p className="mt-1 break-words text-xl font-bold tabular-nums">
                {value}
              </p>
            </div>
          ))}
        </div>
        <details className="mt-4 rounded-xl border border-[#f4e8ee] bg-[#fef2f6] p-3">
          <summary className="cursor-pointer text-sm font-semibold">
            Lägg till en befintlig produkt
          </summary>
          {available.length ? (
            <form
              className="mt-3 flex flex-wrap items-end gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                const product = available.find((p) => String(p.id) === attach);
                if (product && (await onAttach(product))) setAttach("");
              }}
            >
              <div className="min-w-0 flex-1 basis-52">
                <label
                  htmlFor="attach-variant"
                  className="mb-1 block text-xs font-semibold"
                >
                  Fristående produkt
                </label>
                <select
                  id="attach-variant"
                  value={attach}
                  onChange={(e) => setAttach(e.target.value)}
                  className={field}
                >
                  <option value="">Välj produkt</option>
                  {sortInventory(available, "name").map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.maker} · {p.category}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className={secondary}
                disabled={busy || !attach}
              >
                <Plus size={17} /> Lägg i grupp
              </button>
            </form>
          ) : (
            <p className="mt-2 text-sm">
              Inga fristående produkter att lägga till.
            </p>
          )}
        </details>
      </section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Varianter ({members.length})</h2>
        <div className="flex flex-wrap items-center gap-2">
          {members.length > 0 && (
            <div className="relative min-w-0">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-3 text-[#b68b9e]"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={field + " pl-9"}
                aria-label="Sök varianter"
                placeholder="Sök variant..."
              />
            </div>
          )}
          <div
            className="flex rounded-xl bg-[#fef2f6] p-1"
            role="group"
            aria-label="Variantvy"
          >
            {[
              ["cards", "Kort"],
              ["list", "Lista"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => onChangeView(value)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${view === value ? "bg-[#fcd4df]" : "hover:bg-white"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {visible.length ? (
        <div
          className={
            view === "list"
              ? "grid gap-2"
              : "grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
          }
        >
          {visible.map((product) => (
            <InventoryCard
              key={product.id}
              product={product}
              compact={view === "list"}
              busy={busy}
              onEdit={onEdit}
              onAdjust={onAdjust}
              onDelete={onDelete}
            />
          ))}
        </div>
      ) : (
        <div className={panel + " text-center"}>
          <Package className="mx-auto mb-2 text-[#ae6b8c]" size={28} />
          <p className="font-semibold">
            {members.length
              ? "Inga matchande varianter"
              : "Inga varianter ännu ♡"}
          </p>
        </div>
      )}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#edcada] bg-white p-3">
        <p className="text-xs text-[#986c84]">
          Om gruppen tas bort finns alla produkter kvar som fristående
          produkter.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={onRemoveGroup}
          className={secondary + " text-[#a75e81]"}
        >
          <Trash2 size={16} /> Ta bort grupp
        </button>
      </div>
    </>
  );
}
