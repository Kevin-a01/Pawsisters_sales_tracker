// Betalsättens färger och staplar. Beloppen räknas ut i salesUtils.js.
import { Banknote, CreditCard, Wallet, Smartphone } from "lucide-react";
import { panel } from "./SalesLayout";
import { money, paymentTotals, sumSales } from "./salesUtils";

const styles = [
  { Icon: Smartphone, color: "bg-[#e39ab9]", text: "text-[#a75e81]" },
  { Icon: CreditCard, color: "bg-[#b7a3d8]", text: "text-[#76569f]" },
  { Icon: Banknote, color: "bg-[#a5c9b4]", text: "text-[#507e66]" },
  { Icon: Wallet, color: "bg-[#d6b49b]", text: "text-[#99653d]" },
];
export default function PaymentSummary({ sales }) {
  const total = sumSales(sales);
  const groups = paymentTotals(sales);
  return (
    <section className={panel}>
      <h2 className="mb-4 text-lg font-bold text-[#86546e]">Betalsätt ♡</h2>
      <div className="space-y-4">
        {groups.map(({ name, amount }, i) => {
          if (i === 3 && !amount) return null;
          const { Icon, color, text } = styles[i];
          return (
            <div key={name}>
              <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2">
                  <Icon size={17} className={text} aria-hidden="true" />
                  {name}
                </span>
                <span className="font-semibold tabular-nums">
                  {money(amount)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#FEF2F6]">
                <div
                  className={`h-full rounded-full ${color}`}
                  style={{ width: `${total ? (amount / total) * 100 : 0}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      {groups[3].amount > 0 && (
        <p className="mt-4 text-xs leading-relaxed text-[#986c84]">
          Försäljningar med flera betalsätt visas separat eftersom belopp per
          betalsätt inte sparas.
        </p>
      )}
    </section>
  );
}
