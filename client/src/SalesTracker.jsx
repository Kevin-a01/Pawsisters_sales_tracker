// Försäljningssidan samlar formulär, lista, summeringar och dialogen för lagring.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Archive, CalendarHeart, Heart } from "lucide-react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import SalesLayout, {
  field,
  panel,
  primary,
  secondary,
} from "./components/sales/SalesLayout";
import SalesForm from "./components/sales/SalesForm";
import SalesSummary from "./components/sales/SalesSummary";
import SalesList from "./components/sales/SalesList";
import PaymentSummary from "./components/sales/PaymentSummary";
import {
  getConvention,
  jsonRequest,
  rememberConvention,
  salesRequest,
} from "./components/sales/salesApi";
import { money, sumSales } from "./components/sales/salesUtils";

export default function SalesTracker() {
  const { state } = useLocation();
  const [con, setCon] = useState(() =>
    state && "conId" in state
      ? { id: state.conId, title: state.conTitle || "" }
      : getConvention(),
  );
  const [products, setProducts] = useState([]);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showStore, setShowStore] = useState(false);
  const [recent, setRecent] = useState([]);
  const [target, setTarget] = useState("");
  const [isStoring, setIsStoring] = useState(false);
  const [storeError, setStoreError] = useState("");
  const [destLoading, setDestLoading] = useState(false);

  useEffect(() => {
    document.title = "Pawsisters Sales Tracker";
  }, []);
  useEffect(() => {
    if (state && "conId" in state) {
      setCon({ id: state.conId, title: state.conTitle || "" });
    }
  }, [state]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    // Hämta valt konvents produkter eller hela listan om konvent saknas.
    const id = con.id;
    const validId = id != null && id !== "none" && id !== "new";
    const path = validId
      ? `/products?conId=${encodeURIComponent(id)}`
      : "/products";
    salesRequest(path)
      .then((data) => {
        if (!cancelled) setProducts(data);
      })
      .catch(() => {
        if (!cancelled) {
          setProducts([]);
          setError("Kunde inte hämta försäljningar.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [con.id, refresh]);

  useEffect(() => {
    const onFocus = () => setRefresh((previous) => previous + 1);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const onSaved = ({ conId, conTitle }) => {
    setCon({ id: conId, title: conTitle });
    setRefresh((previous) => previous + 1);
    setNotice("Försäljningen är registrerad ♡");
  };

  const deleteProduct = async (sale) => {
    if (!window.confirm(`Vill du ta bort "${sale.product}"?`)) return;
    try {
      await salesRequest(`/products/${sale.id}`, { method: "DELETE" });
      setProducts((previous) =>
        previous.filter((product) => product.id !== sale.id),
      );
      setRefresh((previous) => previous + 1);
      setNotice("Produkten har tagits bort.");
    } catch {
      setNotice("Kunde inte ta bort produkten.");
    }
  };

  // Fyll lagringsdialogen med det aktiva och de senast arkiverade konventen.
  const openStore = async () => {
    setStoreError("");
    setRecent([]);
    setTarget(
      con.id && !["none", "new"].includes(String(con.id)) ? String(con.id) : "",
    );
    setDestLoading(true);
    setShowStore(true);
    try {
      setRecent(await salesRequest("/stored_products/recent"));
    } catch {
      setStoreError("Kunde inte hämta tidigare konvent.");
    } finally {
      setDestLoading(false);
    }
  };

  const destinations = [
    ...(con.id && !["none", "new"].includes(String(con.id))
      ? [{ id: String(con.id), title: con.title || "Aktuellt konvent" }]
      : []),
    ...recent
      .filter((c) => String(c.id ?? c.conId) !== String(con.id))
      .map((c) => ({ id: String(c.id ?? c.conId), title: c.title })),
  ];

  // Jämför listan med servern innan användaren bekräftar lagringen.
  const store = async () => {
    const destination = destinations.find((c) => c.id === target);
    if (!destination || products.length === 0 || isStoring) return;
    setIsStoring(true);
    setStoreError("");
    try {
      const all = await salesRequest("/products");
      const expectedIds = new Set(
        products.map((product) => String(product.id)),
      );
      if (
        all.length !== products.length ||
        all.some((product) => !expectedIds.has(String(product.id)))
      ) {
        setStoreError(
          "Arkivering stoppades: det finns andra eller ändrade aktiva produkter. Uppdatera listan innan du fortsätter.",
        );
        return;
      }
      const activeIds = new Set(
        all
          .map((product) => product.conid ?? product.conId)
          .filter((id) => id != null)
          .map(String),
      );
      if (
        activeIds.size > 1 ||
        (!con.id && activeIds.size > 0 && !activeIds.has(destination.id))
      ) {
        setStoreError(
          "Arkivering stoppades: aktiva produkter tillhör olika konvent eller ett annat aktivt konvent.",
        );
        return;
      }
      if (
        !window.confirm(
          `Lagra ${products.length} produkter i "${destination.title}"? De flyttas från aktiv försäljning.`,
        )
      )
        return;
      const today = new Date();
      const conDate = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
      ].join("-");
      await salesRequest(
        "/stored_products/store",
        jsonRequest("POST", {
          conId: destination.id,
          conTitle: destination.title,
          conDate,
          products: products.map((p) => ({
            productId: p.id,
            price: p.price,
            payment: p.payment,
          })),
        }),
      );
      rememberConvention(null, "");
      setCon({ id: null, title: "" });
      setProducts([]);
      setShowStore(false);
      setRefresh((previous) => previous + 1);
      setNotice("Försäljningen har lagrats ♡");
    } catch {
      setStoreError(
        "Kunde inte lagra försäljningen. Kontrollera historiken innan du försöker igen.",
      );
    } finally {
      setIsStoring(false);
    }
  };

  return (
    <SalesLayout>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#79536b]">
            Pågående försäljning ♡
          </h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-[#986c84]">
            <CalendarHeart size={17} />
            {con.title || ""}
          </p>
        </div>
        <button
          type="button"
          className={secondary}
          disabled={loading || products.length === 0 || Boolean(error)}
          onClick={openStore}
        >
          <Archive size={18} /> Lagra produkter
        </button>
      </div>
      <SalesSummary sales={products} />
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800"
        >
          {error}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => setRefresh((n) => n + 1)}
          >
            Försök igen
          </button>
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4 rounded-xl bg-white p-3 text-sm">
          {notice}
        </p>
      )}
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-5">
          <SalesForm key={con.id ?? "none"} onSaved={onSaved} />
        </div>
        <div className="space-y-5">
          <SalesList
            sales={products}
            onDelete={deleteProduct}
            loading={loading}
          />
          <PaymentSummary sales={products} />
          <Link
            to="/sales-archive"
            className={
              panel +
              " flex items-center justify-between gap-4 hover:border-[#d99ab8]"
            }
          >
            <span className="flex items-center gap-3">
              <Archive className="text-[#ae6b8c]" size={20} />
              <span>
                <span className="block font-semibold">Tidigare konvent</span>
                <span className="mt-1 block text-xs text-[#986c84]">
                  Visa lagrade försäljningar
                </span>
              </span>
            </span>
            <Heart size={18} className="text-[#ae6b8c]" />
          </Link>
        </div>
      </div>
      <Dialog
        open={showStore}
        onClose={() => !isStoring && setShowStore(false)}
        className="relative z-50"
      >
        <div
          className="fixed inset-0 bg-[#79536b]/30 backdrop-blur-sm"
          aria-hidden="true"
        />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-md rounded-3xl border border-[#FCD4DF] bg-white p-6 text-[#79536b] shadow-xl">
            <DialogTitle className="text-xl font-bold">
              Lagra försäljningen ♡
            </DialogTitle>
            <p className="mt-2 text-sm text-[#986c84]">
              {products.length} produkter · {money(sumSales(products))}
            </p>
            <label
              htmlFor="archive-destination"
              className="mb-2 mt-5 block text-sm font-medium"
            >
              Välj konvent
            </label>
            <select
              id="archive-destination"
              className={field}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              disabled={isStoring || destLoading}
            >
              <option value="">
                {destLoading ? "Laddar…" : "Välj konvent"}
              </option>
              {destinations.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            {storeError && (
              <p
                role="alert"
                className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800"
              >
                {storeError}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className={secondary}
                onClick={() => setShowStore(false)}
                disabled={isStoring}
              >
                Avbryt
              </button>
              <button
                type="button"
                className={primary}
                onClick={store}
                disabled={isStoring || destLoading || !target}
              >
                {isStoring ? "Lagrar…" : "Lagra"}
              </button>
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </SalesLayout>
  );
}
