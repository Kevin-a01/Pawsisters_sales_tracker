// Produktkort och kompakt listrad delar alla saldo- och redigeringsknappar.
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Flower2,
  KeyRound,
  Heart,
  ChevronRight,
  HeartHandshake,
  Layers3,
  Package,
  Pencil,
  Sparkles,
  Sticker,
  Trash2,
  Plus,
  Minus,
} from "lucide-react";
import { money } from "../sales/salesUtils";
import { stockStatus } from "./inventoryUtils";
import StockGoalProgress from "./StockGoalProgress";

const categoryStyles = {
  Plushies: {
    Icon: Heart,
    background: "bg-[#fcebdc]",
    color: "text-[#99653d]",
  },
  Stickers: {
    Icon: Sticker,
    background: "bg-[#eae1fa]",
    color: "text-[#76569f]",
  },
  Keychains: {
    Icon: KeyRound,
    background: "bg-[#e2f1e7]",
    color: "text-[#507e66]",
  },
  Övrigt: {
    Icon: Package,
    background: "bg-[#FCD4DF]",
    color: "text-[#a75e81]",
  },
};
const statusStyles = {
  available: { text: "I lager", color: "bg-[#e2f1e7] text-[#426f58]" },
  low: { text: "Få kvar", color: "bg-[#fcebdc] text-[#99653d]" },
  empty: { text: "Slut i lager", color: "bg-[#FCD4DF] text-[#9b416b]" },
};

export function MakerMark({ maker }) {
  const Icon =
    maker === "T" ? Sparkles : maker === "M" ? Flower2 : HeartHandshake;
  const color =
    maker === "T"
      ? "bg-[#eae1fa] text-[#76569f]"
      : maker === "M"
        ? "bg-[#fcebdc] text-[#99653d]"
        : "bg-[#e2f1e7] text-[#507e66]";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold ${color}`}
    >
      <Icon size={14} aria-hidden="true" />
      {maker || "Okänd"}
    </span>
  );
}

// Visa produktens riktiga bild när den finns, annars en enkel kategorisymbol.
export function InventoryImage({ image, name, category, compact, large }) {
  const [failed, setFailed] = useState(false);
  const { Icon, background, color } =
    categoryStyles[category] ?? categoryStyles["Övrigt"];
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl ${large ? "aspect-square max-h-80 w-full" : compact ? "h-16 w-16 sm:h-20 sm:w-20" : "aspect-[5/3] max-h-44 w-full"} ${image && !failed ? "bg-[#faf7f9]" : background}`}
    >
      {image && !failed ? (
        <img
          src={image}
          alt={name}
          loading="lazy"
          className="h-full w-full object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className={`flex flex-col items-center gap-1 ${color}`}>
          <Icon size={compact ? 25 : 42} strokeWidth={1.4} aria-hidden="true" />
          {!compact && <span className="text-xs">Ingen bild</span>}
        </div>
      )}
    </div>
  );
}

const action =
  "inline-flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg border border-[#edcada] bg-white px-2 text-[#86546e] hover:bg-[#FEF2F6] disabled:opacity-40";

export function StockControls({ product, onAdjust, busy }) {
  return (
    <div className="flex items-center gap-1.5" aria-label="Lagerjustering">
      <button
        type="button"
        className={action}
        disabled={busy || Number(product.quantity) <= 0}
        aria-label={`Minska saldo för ${product.name}`}
        onClick={() => onAdjust(product, -1)}
      >
        <Minus size={16} />
      </button>
      <span
        className="min-w-10 text-center text-sm font-bold tabular-nums"
        aria-label="Antal i lager"
      >
        {product.quantity} st
      </span>
      <button
        type="button"
        className={action}
        disabled={busy}
        aria-label={`Öka saldo för ${product.name}`}
        onClick={() => onAdjust(product, 1)}
      >
        <Plus size={16} />
      </button>
      <button
        type="button"
        className={action + " bg-[#fef2f6] text-xs font-bold"}
        disabled={busy}
        aria-label={`Fyll på 10 för ${product.name}`}
        onClick={() => onAdjust(product, 10)}
      >
        +10
      </button>
    </div>
  );
}

export default function InventoryCard({
  product,
  onEdit,
  onDelete,
  onAdjust,
  onGroup,
  busy,
  compact = false,
}) {
  const status = statusStyles[stockStatus(product.quantity)];
  const detailPath = "/inventory?item=" + encodeURIComponent(product.id);
  return (
    <article
      aria-label={product.name}
      className={`min-w-0 rounded-2xl border border-[#FCD4DF] bg-white p-3 shadow-sm transition-colors hover:border-[#d99ab8] ${compact ? "flex flex-wrap items-center gap-3 sm:flex-nowrap" : "flex h-full flex-col gap-3"}`}
    >
      <Link
        to={detailPath}
        className={compact ? "shrink-0 rounded-xl" : "block rounded-xl"}
        aria-label={`Visa ${product.name}`}
      >
        <InventoryImage
          key={product.image || "placeholder"}
          image={product.image}
          name={product.name}
          category={product.category}
          compact={compact}
        />
      </Link>
      <div className={`min-w-0 ${compact ? "flex-1 basis-32" : "flex-1"}`}>
        <div className="flex flex-wrap items-center gap-1.5">
          <MakerMark maker={product.maker} />
          <span
            className={`rounded-lg px-2 py-1 text-xs font-semibold ${status.color}`}
          >
            {status.text}
          </span>
        </div>
        <h3 className="mt-1.5 break-words font-bold leading-snug text-[#79536b]">
          <Link
            to={detailPath}
            className="inline-flex items-center gap-1 hover:underline"
          >
            {product.name}
            <ChevronRight size={16} className="shrink-0" aria-hidden="true" />
          </Link>
        </h3>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-lg font-bold tabular-nums text-[#86546e]">
            {money(Number(product.price))}
          </p>
          <span className="text-xs font-medium text-[#986c84]">
            {product.category}
          </span>
        </div>
        <StockGoalProgress product={product} compact />
        {onGroup && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onGroup(product)}
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#edcada] px-2 py-1.5 text-xs font-semibold text-[#a75e81] hover:bg-[#fef2f6] disabled:opacity-50"
          >
            <Layers3 size={14} /> Varianter
          </button>
        )}
      </div>
      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${compact ? "w-full sm:w-auto sm:justify-end" : "mt-auto border-t border-[#f4e8ee] pt-3"}`}
      >
        <StockControls product={product} onAdjust={onAdjust} busy={busy} />
        <div className="flex gap-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => onEdit(product)}
            className={action}
            aria-label={`Redigera ${product.name}`}
            title="Redigera"
          >
            <Pencil size={16} />
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onDelete(product)}
            className={action + " border-transparent hover:text-[#b73165]"}
            aria-label={`Ta bort ${product.name}`}
            title="Ta bort"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}
