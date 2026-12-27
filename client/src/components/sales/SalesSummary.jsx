// Översiktskorten för totalsumman och respektive skapares andel.
import { createElement } from "react";
import { Flower2, Heart, Sparkles } from "lucide-react";
import { makerTotal, money, sumSales } from "./salesUtils";

export default function SalesSummary({ sales }) {
  const cards = [
    {
      label: "Total försäljning",
      value: sumSales(sales),
      Icon: Heart,
      color: "bg-[#FCD4DF] text-[#9b416b]",
      detail: `${sales.length} registrerade produkter`,
    },
    {
      label: "T",
      value: makerTotal(sales, "T"),
      Icon: Sparkles,
      color: "bg-[#eae1fa] text-[#76569f]",
    },
    {
      label: "M",
      value: makerTotal(sales, "M"),
      Icon: Flower2,
      color: "bg-[#fcebdc] text-[#99653d]",
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
      {cards.map(({ label, value, Icon, color, detail }, index) => (
        <div
          key={label}
          className={`rounded-2xl p-4 sm:p-5 ${color} ${index === 0 ? "col-span-2 sm:col-span-1" : ""}`}
        >
          {createElement(Icon, { size: 22, "aria-hidden": true })}
          <p className="mt-3 text-sm font-medium">{label}</p>
          <p className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">
            {money(value)}
          </p>
          {detail && <p className="mt-1 text-xs">{detail}</p>}
        </div>
      ))}
    </div>
  );
}
