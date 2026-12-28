// Registrera en försäljning. Här finns valen för konvent, betalsätt och skapare.
import { createElement, useEffect, useRef, useState } from "react";
import {
  Banknote,
  CreditCard,
  Flower2,
  Heart,
  HeartHandshake,
  Package,
  X,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { field, panel, primary, secondary } from "./SalesLayout";
import {
  getConvention,
  jsonRequest,
  rememberConvention,
  salesRequest,
} from "./salesApi";
import { makerTotal, money } from "./salesUtils";
import SalesInventoryPicker, {
  SalesInventoryThumbnail,
} from "./SalesInventoryPicker";
import { saleMaker, saleInventoryLabel } from "./salesInventoryUtils";

// Här ändras knapparnas namn och ikoner.
const payments = [
  { name: "Swish", Icon: Smartphone },
  { name: "Kort", Icon: CreditCard },
  { name: "Kontant", Icon: Banknote },
];
const makerOptions = [
  {
    name: "T",
    Icon: Sparkles,
    active: "border-[#9677bf] bg-[#eae1fa]",
    color: "text-[#76569f]",
  },
  {
    name: "M",
    Icon: Flower2,
    active: "border-[#bd946f] bg-[#fcebdc]",
    color: "text-[#99653d]",
  },
  {
    name: "T-M",
    Icon: HeartHandshake,
    active: "border-[#7aaf91] bg-[#e2f1e7]",
    color: "text-[#507e66]",
  },
];

export default function SalesForm({ onSaved }) {
  const [cons, setCons] = useState([]);
  const [conId, setConId] = useState(() => getConvention().id || "");
  const [newTitle, setNewTitle] = useState("");
  const [product, setProduct] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedInventory, setSelectedInventory] = useState(null);
  const [inventoryConflict, setInventoryConflict] = useState(false);
  const submitLock = useRef(false);
  const [price, setPrice] = useState("");
  const [selectedPayments, setSelectedPayments] = useState([]);
  const [maker, setMaker] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const amount = Number(price.replace(",", "."));

  useEffect(() => {
    let cancelled = false;
    salesRequest("/cons/active")
      .then((data) => {
        if (cancelled) return;
        setCons(data);
        setConId((previous) =>
          data.some((c) => String(c.id) === String(previous))
            ? String(previous)
            : previous === "none"
              ? "none"
              : data.length
                ? String(data[0].id)
                : "none",
        );
      })
      .catch(() => {
        if (!cancelled) setError("Kunde inte hämta aktiva konvent.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Val via bild fyller i formuläret, men registrerar aldrig ett köp före bekräftelse.
  function chooseInventory(item) {
    setSelectedInventory(item);
    setProduct(item.name);
    setPrice(String(item.price ?? ""));
    setMaker(saleMaker(item.maker));
    setInventoryConflict(false);
    setError("");
    setPickerOpen(false);
  }

  function switchToManual() {
    setSelectedInventory(null);
    setInventoryConflict(false);
    setProduct("");
    setPrice("");
    setMaker("");
    setError("");
  }

  // Alla obligatoriska val måste vara klara innan knappen aktiveras.
  const canSave =
    !saving &&
    !inventoryConflict &&
    !loading &&
    conId &&
    product.trim() &&
    Number.isFinite(amount) &&
    amount > 0 &&
    selectedPayments.length &&
    maker &&
    (conId !== "new" || newTitle.trim());

  const submit = async (e) => {
    e.preventDefault();
    if (!canSave || submitLock.current) return;
    submitLock.current = true;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      let id = conId === "none" ? null : conId;
      let title = cons.find((c) => String(c.id) === conId)?.title || "";
      if (conId === "new") {
        title = newTitle.trim();
        const created = await salesRequest(
          "/cons",
          jsonRequest("POST", { title }),
        );
        if (created.conId == null) throw new Error("Missing conId");
        id = created.conId;
        setCons((previous) => [{ id, title }, ...previous]);
        setConId(String(id));
        rememberConvention(id, title);
      }
      // Fälten matchar POST /api/products. Flera betalsätt sparas som en sträng.
      const payload = {
        // Rått variantnamn för ID-kontrollen; servern sparar grupp + variant.
        product: product.trim(),
        price: Math.round(amount * 100) / 100,
        payment: payments
          .filter((p) => selectedPayments.includes(p.name))
          .map((p) => p.name)
          .join(", "),
        conId: id,
        maker,
        // Valfri ID-koppling i anropet. Manuella försäljningar använder tidigare beteende.
        ...(selectedInventory ? { inventoryId: selectedInventory.id } : {}),
      };
      const result = await salesRequest(
        "/products",
        jsonRequest("POST", payload),
      );
      if (result.productId == null) throw new Error("Missing productId");
      rememberConvention(id, title);
      setSelectedInventory(null);
      setInventoryConflict(false);
      setProduct("");
      setPrice("");
      setSelectedPayments([]);
      setMaker("");
      setNewTitle("");
      if (!onSaved) setNotice("Försäljningen är registrerad ♡");
      onSaved?.({ conId: id, conTitle: title });
    } catch (err) {
      console.error(err);
      if (err.code === "INVENTORY_UNAVAILABLE" && selectedInventory) {
        setInventoryConflict(true);
        setError(
          "Produkten har ändrats eller är slut i lager. Välj en produkt från Inventory igen.",
        );
      } else {
        setError(
          "Kunde inte registrera försäljningen. Kontrollera anslutningen och listan innan du försöker igen.",
        );
      }
    } finally {
      submitLock.current = false;
      setSaving(false);
    }
  };

  return (
    <section className={panel}>
      <div className="mb-5 flex items-center gap-2">
        <Heart size={19} className="text-[#F4538B]" />
        <h2 className="text-lg font-bold text-[#86546e]">Ny försäljning</h2>
      </div>
      <form className="space-y-4" onSubmit={submit}>
        <div>
          <label
            htmlFor="sale-con"
            className="mb-1.5 block text-sm font-semibold"
          >
            Konvent
          </label>
          <select
            id="sale-con"
            className={field}
            disabled={loading || saving}
            value={conId}
            onChange={(e) => setConId(e.target.value)}
          >
            <option value="" disabled>
              {loading ? "Laddar…" : "Välj konvent"}
            </option>
            <option value="none">Utan aktivt konvent</option>
            {cons.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
            <option value="new">Skapa nytt konvent</option>
          </select>
        </div>
        {conId === "new" && (
          <div>
            <label
              htmlFor="con-title"
              className="mb-1.5 block text-sm font-semibold"
            >
              Konventets namn
            </label>
            <input
              id="con-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className={field}
              placeholder="T.ex. NärCon"
              required
            />
          </div>
        )}
        {/* Manuell registrering finns kvar. Bildväljaren öppnas bara vid behov. */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold">Produkt</span>
          <button
            type="button"
            className={secondary + " text-sm"}
            disabled={saving}
            onClick={() => setPickerOpen(true)}
          >
            <Package size={17} />{" "}
            {selectedInventory ? "Byt produkt" : "Välj från Inventory"}
          </button>
        </div>
        {selectedInventory && (
          <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-[#edcada] bg-[#fef2f6] p-2.5">
            <SalesInventoryThumbnail
              key={selectedInventory.image || "placeholder"}
              image={selectedInventory.image}
              className="h-14 w-14 bg-white"
            />
            <div className="min-w-0 flex-1 basis-24">
              <p className="text-xs font-medium text-[#986c84]">
                Vald från Inventory
              </p>
              {selectedInventory.groupName && (
                <p className="mt-1 break-words text-xs font-medium text-[#986c84]">
                  {selectedInventory.groupName}
                </p>
              )}
              <p className="break-words font-bold">{selectedInventory.name}</p>
              <p className="mt-0.5 text-xs text-[#986c84]">
                {selectedInventory.quantity} st i lager vid val
              </p>
            </div>
            <button
              type="button"
              className={secondary + " !px-2 !py-1.5 text-xs"}
              disabled={saving}
              onClick={switchToManual}
            >
              <X size={14} /> Skriv själv
            </button>
          </div>
        )}
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3">
          <div>
            <label
              htmlFor="sale-product"
              className="mb-1.5 block text-sm font-semibold"
            >
              Produktnamn
            </label>
            <input
              id="sale-product"
              value={
                selectedInventory
                  ? saleInventoryLabel(selectedInventory)
                  : product
              }
              readOnly={Boolean(selectedInventory)}
              disabled={saving}
              onChange={(e) => setProduct(e.target.value)}
              className={field}
              placeholder="Cute cat sticker"
              required
            />
          </div>
          <div>
            <label
              htmlFor="sale-price"
              className="mb-1.5 block text-sm font-semibold"
            >
              Pris (kr)
            </label>
            <input
              id="sale-price"
              value={price}
              disabled={saving}
              onChange={(e) => setPrice(e.target.value)}
              className={field}
              inputMode="decimal"
              placeholder="0"
              required
            />
          </div>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Betalsätt</legend>
          <div className="grid grid-cols-3 gap-2">
            {payments.map(({ name, Icon }) => (
              <button
                type="button"
                key={name}
                aria-pressed={selectedPayments.includes(name)}
                disabled={saving}
                onClick={() =>
                  setSelectedPayments((old) =>
                    old.includes(name)
                      ? old.filter((x) => x !== name)
                      : [...old, name],
                  )
                }
                className={`flex min-w-0 flex-col items-center gap-2 rounded-xl border-2 px-1 py-3 text-xs font-medium sm:text-sm ${selectedPayments.includes(name) ? "border-[#d990b3] bg-[#FCD4DF]" : "border-[#f6e5ed] bg-[#FEF2F6] hover:border-pink-200"}`}
              >
                {createElement(Icon, { size: 22, className: "text-[#ae6b8c]" })}
                {name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Maker</legend>
          <div className="grid grid-cols-3 gap-2">
            {makerOptions.map(({ name, Icon, active, color }) => (
              <button
                type="button"
                key={name}
                aria-pressed={maker === name}
                disabled={saving}
                onClick={() => setMaker(name)}
                className={`flex flex-col items-center gap-1 rounded-xl border-2 p-3 font-semibold ${color} ${maker === name ? active : "border-[#f6e5ed] bg-white hover:bg-[#FEF2F6]"}`}
              >
                {createElement(Icon, { size: 22 })}
                {name}
                <span className="text-xs font-normal">{name === "T-M"}</span>
              </button>
            ))}
          </div>
        </fieldset>
        {maker === "T-M" && amount > 0 && Number.isFinite(amount) && (
          <p className="rounded-xl bg-[#e2f1e7] p-2 text-center text-xs text-[#507e66]">
            T: {money(makerTotal([{ price: amount, maker }], "T"))} · M:{" "}
            {money(makerTotal([{ price: amount, maker }], "M"))}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-sm font-medium text-[#507e66]">
            {notice}
          </p>
        )}
        <button
          type="submit"
          className={primary + " w-full"}
          disabled={!canSave}
        >
          <Heart size={17} />{" "}
          {saving ? "Registrerar…" : "Registrera försäljning"}
        </button>
      </form>
      {pickerOpen && (
        <SalesInventoryPicker
          onChoose={chooseInventory}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </section>
  );
}
