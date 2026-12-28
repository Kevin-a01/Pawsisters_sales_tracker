// Maker-färger för commissions.
import { Flower2, HeartHandshake, Sparkles } from "lucide-react";

export default function CommissionMakerBadge({ maker }) {
  const Icon =
    maker === "T" ? Sparkles : maker === "M" ? Flower2 : HeartHandshake;
  const color =
    maker === "T"
      ? "bg-[#eae1fa] text-[#76569f]"
      : maker === "M"
        ? "bg-[#fcebdc] text-[#99653d]"
        : "bg-[#e2f1e7] text-[#426f58]";
  return (
    <span
      className={
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold " +
        color
      }
    >
      <Icon size={15} aria-hidden="true" /> {maker}
    </span>
  );
}
