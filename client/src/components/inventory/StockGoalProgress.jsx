// Samma beräkning på produktkortet och detaljsidan. Ingen extra lagerräkning sparas.
import { stockGoalProgress } from "./inventoryUtils";
import { CheckCircle2 } from "lucide-react";

export default function StockGoalProgress({ product, compact = false }) {
  const progress = stockGoalProgress(product);
  if (!progress) return null;
  const { goal, quantity, percent, remaining } = progress;
  return (
    <div className={compact ? "mt-2" : "mt-4 rounded-2xl bg-[#fef2f6] p-4"}>
      <div className="flex flex-wrap items-baseline justify-between gap-1 text-xs font-semibold">
        <span>
          {quantity} / {goal} st
        </span>
        <span
          className={
            remaining
              ? "text-[#a75e81]"
              : "inline-flex items-center gap-1 text-[#426f58]"
          }
        >
          {remaining ? (
            remaining + " kvar att göra"
          ) : (
            <>
              <CheckCircle2 size={14} /> Målet nått ♡
            </>
          )}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Lagermål"
        aria-valuenow={Math.min(quantity, goal)}
        aria-valuemin={0}
        aria-valuemax={goal}
        className="mt-2 h-2 overflow-hidden rounded-full bg-[#eedce5]"
      >
        <div
          className={`h-full rounded-full transition-all ${remaining ? "bg-[#d58eaf]" : "bg-[#81b49a]"}`}
          style={{ width: percent + "%" }}
        />
      </div>
    </div>
  );
}
