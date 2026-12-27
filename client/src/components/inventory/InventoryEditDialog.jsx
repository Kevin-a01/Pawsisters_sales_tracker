// Dialogen för pris och antal. Validera båda fälten innan ändringen skickas.
import { useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { Heart } from "lucide-react";
import { field, primary, secondary } from "../sales/SalesLayout";
import { parseInventoryNumbers } from "./inventoryUtils";

export default function InventoryEditDialog({ product, onClose, onSave }) {
  const [price, setPrice] = useState(String(product.price));
  const [quantity, setQuantity] = useState(String(product.quantity));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const values = parseInventoryNumbers(price, quantity);

  async function submit(e) {
    e.preventDefault();
    if (!values || saving) return;
    setSaving(true);
    setError("");
    try { await onSave(product.id, values); onClose(); }
    catch { setError("Kunde inte uppdatera produkten. Försök igen."); }
    finally { setSaving(false); }
  }

  return <Dialog open={true} onClose={() => !saving && onClose()} className="relative z-50">
    <div className="fixed inset-0 bg-[#79536b]/30 backdrop-blur-sm" aria-hidden="true"/>
    <div className="fixed inset-0 flex items-center justify-center p-4">
      <DialogPanel className="w-full max-w-md rounded-3xl border border-[#FCD4DF] bg-white p-6 text-[#79536b] shadow-xl">
        <DialogTitle className="text-xl font-bold">Redigera produkt ♡</DialogTitle>
        <p className="mt-1 break-words text-sm text-[#986c84]">{product.name}</p>
        <form className="mt-5 space-y-4" onSubmit={submit}>
          <div><label htmlFor="edit-inv-price" className="mb-1.5 block text-sm font-semibold">Pris (kr)</label><input id="edit-inv-price" className={field} inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} required/></div>
          <div><label htmlFor="edit-inv-quantity" className="mb-1.5 block text-sm font-semibold">Antal i lager</label><input id="edit-inv-quantity" className={field} inputMode="numeric" value={quantity} onChange={e => setQuantity(e.target.value)} required/></div>
          {price && quantity && !values && <p className="text-sm text-red-800">Ange ett giltigt pris och ett helt antal (0 eller mer).</p>}
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2"><button type="button" className={secondary} disabled={saving} onClick={onClose}>Avbryt</button><button type="submit" className={primary} disabled={!values || saving}><Heart size={16}/> {saving ? "Sparar…" : "Spara ändringar"}</button></div>
        </form>
      </DialogPanel>
    </div>
  </Dialog>;
}
