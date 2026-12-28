// Kortet visar själva beställningen. Försäljningshistorik och pris påverkas inte.
import {
  Archive,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Pencil,
} from "lucide-react";
import { primary, secondary } from "../sales/SalesLayout";
import { money } from "../sales/salesUtils";
import { commissionDate } from "./commissionUtils";
import CommissionMakerBadge from "./CommissionMakerBadge";

export default function CommissionCard({
  item,
  onDetails,
  onEdit,
  onArchive,
  busy,
}) {
  const archived = Boolean(item.archived_at);
  return (
    <article
      aria-label={item.title}
      className="flex min-w-0 flex-col rounded-2xl border border-[#FCD4DF] bg-white p-4 shadow-sm transition hover:border-[#d99ab8] sm:p-5"
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${archived ? "bg-[#e2f1e7] text-[#426f58]" : "bg-[#fcd4df] text-[#a75e81]"}`}
        >
          {archived ? <Archive size={23} /> : <ClipboardList size={23} />}
        </div>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            className="flex w-full items-start justify-between gap-2 text-left hover:text-[#bd6390]"
            onClick={() => onDetails(item)}
            aria-label={"Visa detaljer för " + item.title}
          >
            <h3 className="break-words font-bold leading-snug">{item.title}</h3>
            <ChevronRight
              className="mt-0.5 shrink-0 text-[#b4879e]"
              size={17}
            />
          </button>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <CommissionMakerBadge maker={item.maker} />
            <span
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${archived ? "bg-[#e2f1e7] text-[#426f58]" : "bg-[#fef2f6] text-[#986c84]"}`}
            >
              {archived ? "Lagrad" : "Pågående"}
            </span>
          </div>
        </div>
      </div>
      <p className="mt-4 line-clamp-3 min-h-10 whitespace-pre-line break-words text-sm leading-relaxed text-[#986c84]">
        {item.description || "Ingen beskrivning."}
      </p>
      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-end justify-between gap-2 rounded-xl bg-[#fef2f6] p-3">
          <div>
            <p className="text-xs font-medium text-[#986c84]">Pris</p>
            <p className="mt-0.5 break-words text-xl font-bold tabular-nums text-[#86546e]">
              {money(Number(item.price))}
            </p>
          </div>
          <span className="flex flex-wrap items-center gap-1 text-xs text-[#986c84]">
            <CalendarDays size={14} /> {archived ? "Lagrad " : "Skapad "}
            {commissionDate(archived ? item.archived_at : item.created_at)}
          </span>
        </div>
        {!archived && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={primary + " flex-1 !py-2.5"}
              disabled={busy}
              onClick={() => onArchive(item)}
            >
              <CheckCircle2 size={16} /> Klar &amp; lagra
            </button>
            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={() => onEdit(item)}
              aria-label={"Redigera " + item.title}
              title="Redigera"
            >
              <Pencil size={16} />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
