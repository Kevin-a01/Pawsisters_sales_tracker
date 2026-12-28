// Skapa en tom grupp, gruppera en befintlig produkt eller byt gruppnamn.
import { useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { Layers3 } from "lucide-react";
import { field, primary, secondary } from "../sales/SalesLayout";

export default function InventoryGroupDialog({
  group,
  product,
  onSave,
  onClose,
}) {
  const [name, setName] = useState(group?.name || product?.name || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    if (saving || !name.trim()) return;
    setSaving(true);
    setError("");
    try {
      await onSave(name.trim());
      onClose();
    } catch (error) {
      setError(
        error.message === "API-fel (409)"
          ? "Namnet används redan eller produkten har flyttats. Uppdatera lagret och försök igen."
          : "Kunde inte spara gruppen.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <Dialog
      open={true}
      onClose={() => !saving && onClose()}
      className="fixed inset-0 z-50"
    >
      <div
        className="fixed inset-0 bg-[#79536b]/30 backdrop-blur-sm"
        aria-hidden="true"
      />
      <div className="fixed inset-0 flex items-center justify-center p-3">
        <DialogPanel className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#FCD4DF] bg-white p-5 text-[#79536b] shadow-xl">
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <Layers3 size={21} /> {group ? "Byt gruppnamn" : "Ny produktgrupp"}{" "}
            ♡
          </DialogTitle>
          <form className="mt-4 space-y-4" onSubmit={submit}>
            {product && (
              <p className="rounded-xl bg-[#fef2f6] p-3 text-sm">
                Produkten <strong>{product.name}</strong> blir den första
                varianten. Dess pris, bild och saldo ändras inte.
              </p>
            )}
            <div>
              <label
                htmlFor="inventory-group-name"
                className="mb-1.5 block text-sm font-semibold"
              >
                Gruppnamn
              </label>
              <input
                id="inventory-group-name"
                className={field}
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="T.ex. Eevee"
                required
                disabled={saving}
              />
            </div>
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 p-3 text-sm text-red-800"
              >
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className={secondary}
                disabled={saving}
                onClick={onClose}
              >
                Avbryt
              </button>
              <button
                type="submit"
                className={primary}
                disabled={
                  saving ||
                  !name.trim() ||
                  Boolean(group && group.name === name.trim())
                }
              >
                {saving ? "Sparar…" : group ? "Spara namn" : "Skapa grupp"}
              </button>
            </div>
          </form>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
