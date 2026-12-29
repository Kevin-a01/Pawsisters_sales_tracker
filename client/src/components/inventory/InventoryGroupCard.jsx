// Ett samlat kort för alla varianter. Inga saldon ändras på gruppnivå.
import { ChevronRight, Layers3, Package } from "lucide-react";
import { Link } from "react-router-dom";
import { money } from "../sales/salesUtils";
import { MakerMark } from "./InventoryCard";
import { inventoryStatusCounts, totalRemainingToMake } from "./inventoryUtils";

export default function InventoryGroupCard({ entry, compact }) {
  const { group, matching, members, quantity, maker } = entry;
  const prices = matching.map((p) => Number(p.price)).filter(Number.isFinite);
  const min = Math.min(...prices),
    max = Math.max(...prices);
  const price = prices.length
    ? min === max
      ? money(min)
      : money(min) + " – " + money(max)
    : "";
  const counts = inventoryStatusCounts(matching);
  const remaining = totalRemainingToMake(matching);
  const thumbnails = [
    ...members.filter((p) => p.image),
    ...members.filter((p) => !p.image),
  ].slice(0, 3);
  return (
    <Link
      to={"/inventory?group=" + encodeURIComponent(group.id)}
      aria-label={"Öppna produktgruppen " + group.name}
      className={`group min-w-0 rounded-2xl border border-[#FCD4DF] bg-white p-3 shadow-sm transition hover:border-[#d99ab8] hover:shadow-md ${compact ? "flex flex-wrap items-center gap-3 sm:flex-nowrap" : "flex h-full flex-col gap-3"}`}
    >
      <div
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#fef2f6] ${compact ? "h-16 w-16 sm:h-20 sm:w-20" : "aspect-[5/3] max-h-44 w-full p-3"}`}
      >
        {thumbnails.length ? (
          <div
            className={`grid h-full w-full gap-1 ${compact || thumbnails.length === 1 ? "grid-cols-1" : thumbnails.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}
          >
            {thumbnails.slice(0, compact ? 1 : 3).map((product, index) => (
              <div
                key={product.id}
                className={`flex min-w-0 items-center justify-center overflow-hidden rounded-lg ${["bg-[#eae1fa]", "bg-[#fcebdc]", "bg-[#e2f1e7]"][index]}`}
              >
                {product.image ? (
                  <img
                    src={product.image}
                    alt=""
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                ) : (
                  <Package
                    size={compact ? 25 : 30}
                    strokeWidth={1.5}
                    className="text-[#a75e81]"
                    aria-hidden="true"
                  />
                )}
              </div>
            ))}
          </div>
        ) : (
          <Layers3
            size={compact ? 27 : 42}
            strokeWidth={1.5}
            className="text-[#ae6b8c]"
            aria-hidden="true"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#FCD4DF] px-2 py-1 text-xs font-semibold text-[#86546e]">
            <Layers3 size={14} /> Produktgrupp
          </span>
          {members.length > 0 && <MakerMark maker={maker} />}
        </div>
        <h3 className="mt-1.5 break-words font-bold text-[#79536b]">
          {group.name}
        </h3>
        <p className="mt-1 text-sm font-medium text-[#986c84]">
          {members.length} {members.length === 1 ? "variant" : "varianter"}
          {matching.length !== members.length
            ? " · " + matching.length + " matchar"
            : ""}
        </p>
        {price && (
          <p className="mt-1 text-lg font-bold tabular-nums text-[#86546e]">
            {price}
          </p>
        )}
      </div>
      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${compact ? "w-full sm:w-auto sm:justify-end" : "mt-auto border-t border-[#f4e8ee] pt-3"}`}
      >
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          <span className="rounded-lg bg-[#e2f1e7] px-2 py-1.5 text-[#426f58]">
            {quantity} st i lager
          </span>
          {counts.low > 0 && (
            <span className="rounded-lg bg-[#fcebdc] px-2 py-1.5 text-[#99653d]">
              {counts.low} få kvar
            </span>
          )}
          {remaining > 0 && (
            <span className="rounded-lg bg-[#f4e3ef] px-2 py-1.5 text-[#86546e]">
              {remaining} kvar att göra
            </span>
          )}
          {counts.empty > 0 && (
            <span className="rounded-lg bg-[#fbe6ec] px-2 py-1.5 text-[#9b416b]">
              {counts.empty} slut
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#a75e81]">
          Visa{" "}
          <ChevronRight
            size={17}
            className="transition group-hover:translate-x-0.5"
          />
        </span>
      </div>
    </Link>
  );
}
