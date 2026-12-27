// Produktkortet visar bild, skapare och saldo. Inventory.jsx hanterar ändringar.
import { useState } from "react";
import { Flower2, HeartHandshake, Package, Pencil, Pin, Sparkles, Sticker, Trash2 } from "lucide-react";
import { money } from "../sales/salesUtils";
import { stockStatus } from "./inventoryUtils";

const categoryStyles = {
  Virkat: { Icon: Flower2, background: "bg-[#fcebdc]", color: "text-[#99653d]" },
  Stickers: { Icon: Sticker, background: "bg-[#eae1fa]", color: "text-[#76569f]" },
  Pins: { Icon: Pin, background: "bg-[#e2f1e7]", color: "text-[#507e66]" },
  Övrigt: { Icon: Package, background: "bg-[#FCD4DF]", color: "text-[#a75e81]" },
};
const statusStyles = {
  available: { text: "I lager", color: "bg-[#e2f1e7] text-[#426f58]" },
  low: { text: "Få kvar", color: "bg-[#fcebdc] text-[#99653d]" },
  empty: { text: "Slut i lager", color: "bg-[#FCD4DF] text-[#9b416b]" },
};

export function MakerMark({ maker }) {
  const Icon = maker === "T" ? Sparkles : maker === "M" ? Flower2 : HeartHandshake;
  const color = maker === "T" ? "bg-[#eae1fa] text-[#76569f]" : maker === "M" ? "bg-[#fcebdc] text-[#99653d]" : "bg-[#e2f1e7] text-[#507e66]";
  return <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm font-semibold ${color}`}><Icon size={16}/>{maker}</span>;
}

function InventoryImage({ image, name, category }) {
  const [failed, setFailed] = useState(false);
  const { Icon, background, color } = categoryStyles[category] ?? categoryStyles["Övrigt"];
  return <div className={`relative flex aspect-square w-full shrink-0 items-center justify-center overflow-hidden rounded-xl ${background}`}>
    {image && !failed ? <img src={image} alt={name} loading="lazy" className="h-full w-full object-contain" onError={() => setFailed(true)}/> : <div className={`flex flex-col items-center gap-1 ${color}`}><Icon size={32} strokeWidth={1.5} aria-hidden="true"/><span className="text-xs">Ingen bild</span></div>}
  </div>;
}

export default function InventoryCard({ product, onEdit, onDelete, busy }) {
  const status = statusStyles[stockStatus(product.quantity)];
  return (
    <article className="group min-w-0 overflow-hidden rounded-2xl border border-[#FCD4DF] bg-white p-3 shadow-sm transition-colors hover:border-[#d99ab8] sm:p-4">
      <div className="grid grid-cols-[80px_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[94px_minmax(0,1fr)]">
        <InventoryImage key={product.image || "placeholder"} image={product.image} name={product.name} category={product.category}/>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[#FEF2F6] px-2 py-1 text-xs font-medium text-[#986c84]">{product.category}</span>
            <span className={`rounded-full px-2 py-1 text-xs font-semibold ${status.color}`}>{status.text}</span>
          </div>
          <h3 className="mt-2 break-words text-base font-bold leading-snug text-[#79536b]">{product.name}</h3>
          <p className="mt-1 text-lg font-bold tabular-nums text-[#86546e]">{money(Number(product.price))}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f4e8ee] pt-3">
        <div className="flex items-center gap-2 text-sm"><Package size={17} className="text-[#ae6b8c]"/><span className="text-[#986c84]">I lager:</span><span className="font-bold tabular-nums text-[#79536b]">{product.quantity} st</span></div>
        <div className="flex gap-1">
          <button type="button" disabled={busy} onClick={() => onEdit(product)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#edcada] text-[#86546e] hover:bg-[#FEF2F6] disabled:opacity-40" aria-label={`Redigera ${product.name}`} title="Redigera"><Pencil size={16}/></button>
          <button type="button" disabled={busy} onClick={() => onDelete(product)} className="flex h-9 w-9 items-center justify-center rounded-lg text-[#986c84] hover:bg-[#FEF2F6] hover:text-[#b73165] disabled:opacity-40" aria-label={`Ta bort ${product.name}`} title="Ta bort"><Trash2 size={16}/></button>
        </div>
      </div>
    </article>
  );
}
