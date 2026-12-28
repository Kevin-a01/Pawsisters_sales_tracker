// Bildväljaren laddar aktuellt Inventory när den öppnas. Ett klick fyller bara i formuläret.
import { useEffect, useRef, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { ChevronLeft, ChevronRight, Package, Search, X } from "lucide-react";
import { getInventory, getInventoryGroups } from "../inventory/inventoryApi";
import { field, secondary } from "./SalesLayout";
import { money } from "./salesUtils";
import {
  filterSaleInventory,
  saleMaker,
  saleInventoryLabel,
  withSaleInventoryGroups,
} from "./salesInventoryUtils";

const pageSize = 12;

export function SalesInventoryThumbnail({ image, className = "" }) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={
        "flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#fef2f6] " +
        className
      }
    >
      {image && !failed ? (
        <img
          src={image}
          alt=""
          className="h-full w-full object-contain"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <Package
          size={28}
          strokeWidth={1.5}
          className="text-[#ae6b8c]"
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export default function SalesInventoryPicker({ onChoose, onClose }) {
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState("");
  const [maker, setMaker] = useState("");
  const [showEmpty, setShowEmpty] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const closeRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    // Grupper hämtas från befintligt API. Samma ID används som tidigare vid köp.
    Promise.all([getInventory(), getInventoryGroups()])
      .then(([items, groups]) => {
        if (!cancelled) setProducts(withSaleInventoryGroups(items, groups));
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [retry]);

  const matching = filterSaleInventory(products, { query, maker, showEmpty });
  const pages = Math.max(1, Math.ceil(matching.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = matching.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  // Börja längst upp i listan efter sökning eller sidbyte.
  useEffect(() => {
    listRef.current?.scrollTo(0, 0);
  }, [currentPage, query, maker, showEmpty]);

  return (
    <Dialog
      open={true}
      onClose={onClose}
      initialFocus={closeRef}
      className="fixed inset-0 z-50"
    >
      <div
        className="fixed inset-0 bg-[#79536b]/30 backdrop-blur-sm"
        aria-hidden="true"
      />
      <div className="fixed inset-0 flex items-center justify-center p-3 sm:p-5">
        <DialogPanel className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#FCD4DF] bg-white text-[#79536b] shadow-xl">
          <div className="shrink-0 border-b border-[#f4e8ee] p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <DialogTitle className="flex items-center gap-2 text-xl font-bold text-[#86546e]">
                  <Package size={22} /> Välj från Inventory ♡
                </DialogTitle>
                <p className="mt-1 text-sm text-[#986c84]">
                  Tryck på en produkt för att fylla i försäljningen.
                </p>
              </div>
              <button
                type="button"
                className={secondary + " !p-2"}
                onClick={onClose}
                ref={closeRef}
                aria-label="Stäng produktväljaren"
              >
                <X size={20} />
              </button>
            </div>
            <div className="relative mt-4">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-3 text-[#b68b9e]"
              />
              <input
                className={field + " pl-10"}
                aria-label="Sök i Inventory"
                placeholder="Sök produkt eller grupp..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div
                role="group"
                aria-label="Filtrera maker"
                className="flex flex-wrap gap-1.5"
              >
                {[
                  ["", "Alla"],
                  ["T", "T"],
                  ["M", "M"],
                  ["T-M", "T-M"],
                ].map(([value, label]) => (
                  <button
                    type="button"
                    key={value}
                    aria-pressed={maker === value}
                    onClick={() => {
                      setMaker(value);
                      setPage(1);
                    }}
                    className={`rounded-full border border-[#FCD4DF] px-3 py-1.5 text-sm font-medium ${maker === value ? "bg-[#FCD4DF] text-[#86546e]" : "bg-white text-[#986c84] hover:bg-[#fef2f6]"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#986c84]">
                <input
                  type="checkbox"
                  checked={showEmpty}
                  onChange={(e) => {
                    setShowEmpty(e.target.checked);
                    setPage(1);
                  }}
                  className="accent-[#c54477]"
                />{" "}
                Visa slutsålda
              </label>
            </div>
          </div>
          {/* Bara produktlistan scrollar, så sökning och stäng alltid är synliga. */}
          <div
            ref={listRef}
            className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5"
          >
            {loading ? (
              <p role="status" className="py-8 text-center text-sm">
                Hämtar Inventory…
              </p>
            ) : error ? (
              <div
                role="alert"
                className="rounded-xl bg-red-50 p-4 text-sm text-red-800"
              >
                <p>
                  Kunde inte hämta Inventory och produktgrupper. Du kan
                  fortfarande skriva en produkt manuellt.
                </p>
                <button
                  type="button"
                  className={secondary + " mt-3"}
                  onClick={() => setRetry((n) => n + 1)}
                >
                  Försök igen
                </button>
              </div>
            ) : !matching.length ? (
              <div className="py-8 text-center text-sm text-[#986c84]">
                <Package size={27} className="mx-auto mb-2" />
                <p>Inga produkter hittades.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {visible.map((item) => {
                  const unavailable = Number(item.quantity) <= 0 || !item.name;
                  const owner = saleMaker(item.maker);
                  return (
                    <button
                      type="button"
                      key={item.id}
                      disabled={unavailable}
                      aria-label={`Välj ${saleInventoryLabel(item)}, ${money(Number(item.price))}, ${owner || "okänd maker"}, ${unavailable ? "slut i lager" : item.quantity + " i lager"}`}
                      onClick={() => onChoose(item)}
                      className="flex min-w-0 flex-col gap-2 rounded-2xl border border-[#edcada] bg-white p-2 text-left transition hover:border-[#c54477] hover:bg-[#fef9fb] focus-visible:outline-2 focus-visible:outline-[#c54477] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <SalesInventoryThumbnail
                        key={item.image || "placeholder"}
                        image={item.image}
                        className="aspect-[4/3] w-full"
                      />
                      <div className="min-w-0 w-full">
                        {item.groupName && (
                          <span className="block break-words text-xs font-medium leading-snug text-[#986c84]">
                            {item.groupName}
                          </span>
                        )}
                        <span className="block break-words text-sm font-bold leading-snug">
                          {item.name}
                        </span>
                      </div>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-1">
                        <span className="font-bold tabular-nums text-[#86546e]">
                          {money(Number(item.price))}
                        </span>
                        {owner && (
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${owner === "T" ? "bg-[#eae1fa] text-[#76569f]" : owner === "M" ? "bg-[#fcebdc] text-[#99653d]" : "bg-[#e2f1e7] text-[#426f58]"}`}
                          >
                            {owner}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-xs font-medium ${unavailable ? "text-[#9b416b]" : Number(item.quantity) <= 5 ? "text-[#99653d]" : "text-[#426f58]"}`}
                      >
                        {unavailable
                          ? "Slut i lager"
                          : item.quantity + " st i lager"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#f4e8ee] bg-white p-3 text-xs text-[#986c84] sm:px-5">
            <span>
              {loading || error ? "" : matching.length + " produkter"}
            </span>
            <div className="flex items-center gap-2">
              {!loading && !error && pages > 1 && (
                <>
                  <button
                    type="button"
                    className={secondary + " !p-2"}
                    onClick={() => setPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    aria-label="Föregående produktsida"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span>
                    {currentPage} / {pages}
                  </span>
                  <button
                    type="button"
                    className={secondary + " !p-2"}
                    onClick={() => setPage(currentPage + 1)}
                    disabled={currentPage === pages}
                    aria-label="Nästa produktsida"
                  >
                    <ChevronRight size={16} />
                  </button>
                </>
              )}
              <button type="button" className={secondary} onClick={onClose}>
                Tillbaka
              </button>
            </div>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
