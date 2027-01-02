// Historik för ett konvent. Maker-valet styr både listan och statistiken.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { HeartHandshake } from "lucide-react";
import SalesLayout, { panel, secondary } from "../components/sales/SalesLayout";
import SalesSummary from "../components/sales/SalesSummary";
import SalesList from "../components/sales/SalesList";
import PaymentSummary from "../components/sales/PaymentSummary";
import { salesRequest } from "../components/sales/salesApi";
import {
  money,
  sumSales,
  dateKey,
  filterSales,
  topSoldProducts,
} from "../components/sales/salesUtils";

import useArchiveMaker from "../components/sales/useArchiveMaker";

const COLORS = ["#d99ab8", "#b7a3d8", "#e7bb97", "#a5c9b4", "#F4538B"];

export default function SalesDetail() {
  const { conId } = useParams();
  const [sales, setSales] = useState([]);
  const { maker, setMaker, makerQuery } = useArchiveMaker();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const conTitle = sales[0]?.title || "Försäljningsdetaljer";
  useEffect(() => {
    document.title = `Pawsisters – ${conTitle}`;
  }, [conTitle]);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setSales([]);
    salesRequest(`/stored_products/${conId}`)
      .then((data) => {
        if (!cancelled) setSales(data);
      })
      .catch(() => {
        if (!cancelled) setError("Kunde inte hämta försäljningsdata.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [conId]);
  // Hitta tidsperioden för hela konventet, även om försäljningen pågick i flera dagar.
  const dates = sales
    .map((s) => dateKey(s.date))
    .filter(Boolean)
    .sort();
  const endDate = sales
    .map((s) => dateKey(s.end_date) || dateKey(s.date))
    .filter(Boolean)
    .sort()
    .at(-1);

  // Behåll alla hämtade rader för listans maker-val och konventets datum.
  // Summeringar och diagram använder enbart de matchande raderna.
  const filteredSales = filterSales(sales, { maker });
  const topProducts = topSoldProducts(filteredSales);

  return (
    <SalesLayout section="archive">
      <Link to={"/sales-archive" + makerQuery} className={secondary + " mb-5"}>
        Tillbaka till lagringen
      </Link>
      {loading ? (
        <p role="status" className={panel}>
          Laddar försäljning…
        </p>
      ) : error ? (
        <p role="alert" className={panel}>
          {error}
        </p>
      ) : (
        <>
          <h1 className="text-3xl font-bold tracking-tight">{conTitle}</h1>
          <p className="mb-6 mt-2 text-sm text-[#986c84]">
            {dates[0]}
            {endDate && endDate !== dates[0] ? " – " + endDate : ""} ·{" "}
            {maker
              ? `${filteredSales.length} av ${sales.length} produkter · Maker ${maker}`
              : `${sales.length} produkter`}
          </p>
          <SalesSummary sales={filteredSales} />
          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
            <SalesList
              key={conId}
              sales={sales}
              archived
              makerFilter={maker}
              onMakerChange={setMaker}
            />
            <div className="space-y-5">
              <PaymentSummary sales={filteredSales} />
              <div className="rounded-2xl bg-[#e2f1e7] p-4 text-[#507e66]">
                <div className="flex items-center gap-2 font-semibold">
                  <HeartHandshake size={20} /> Gemensam försäljning · T-M
                </div>
                <p className="mt-2 text-xl font-bold">
                  {money(
                    sumSales(filteredSales.filter((s) => s.maker === "T-M")),
                  )}
                </p>
              </div>
              <section className={panel}>
                <h2 className="text-lg font-bold text-[#86546e]">
                  Topp 5 sålda produkter
                </h2>
                {topProducts.length === 0 ? (
                  <p className="mt-3 text-sm">Ingen statistik ännu.</p>
                ) : (
                  <div className="mt-3 h-64 min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          dataKey="total_sold"
                          nameKey="product"
                          data={topProducts}
                          innerRadius={45}
                          outerRadius={80}
                          paddingAngle={3}
                        >
                          {topProducts.map((item, i) => (
                            <Cell
                              key={item.product}
                              fill={COLORS[i % COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => [value, "Sålda"]} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </SalesLayout>
  );
}
