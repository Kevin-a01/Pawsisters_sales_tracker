// Redigera namn, kategori, maker, pris, antal och valfri ny bild.
import { useEffect, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { Heart, ImagePlus } from "lucide-react";
import { field, primary, secondary } from "../sales/SalesLayout";
import {
  changedInventoryFields,
  inventoryCategories,
  inventoryMakers,
  parseInventoryNumbers,
} from "./inventoryUtils";

export default function InventoryEditDialog({
  product,
  makers = [],
  variantGroups = [],
  groupsAvailable = false,
  onClose,
  onSave,
}) {
  const [name, setName] = useState(product.name || "");
  const [category, setCategory] = useState(product.category || "");
  const [maker, setMaker] = useState(product.maker || "");
  const [price, setPrice] = useState(String(product.price));
  const [quantity, setQuantity] = useState(String(product.quantity));
  const [groupId, setGroupId] = useState(String(product.group_id ?? ""));
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState("");
  const values = parseInventoryNumbers(price, quantity);
  const fields = values
    ? changedInventoryFields(product, {
        ...values,
        name: name.trim(),
        category,
        maker,
      })
    : {};
  if (groupsAvailable && groupId !== String(product.group_id ?? "")) {
    fields.group_id = groupId ? Number(groupId) : null;
    fields.expectedGroupId = product.group_id ?? null;
  }
  const canSave =
    values &&
    name.trim() &&
    category &&
    maker &&
    !imageError &&
    (Object.keys(fields).length || image);
  const categoryOptions = [
    ...new Set([...inventoryCategories, product.category].filter(Boolean)),
  ];
  const makerOptions = [
    ...new Set(
      [
        ...inventoryMakers,
        ...makers.filter((m) => m === "T-M"),
        product.maker,
      ].filter(Boolean),
    ),
  ];

  useEffect(() => {
    if (!image) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  // Utan ny bild skickas bara ändrade text- och sifferfält som JSON.
  function chooseImage(event) {
    const file = event.target.files?.[0];
    setImageError("");
    if (
      file &&
      (!["image/jpeg", "image/png"].includes(file.type) ||
        file.size > 10 * 1024 * 1024)
    ) {
      setImageError("Välj JPG eller PNG, högst 10 MB.");
      setImage(null);
      event.target.value = "";
      return;
    }
    setImage(file || null);
  }

  async function submit(event) {
    event.preventDefault();
    if (!canSave || saving) return;
    setSaving(true);
    setError("");
    try {
      let payload = fields;
      if (image) {
        payload = new FormData();
        Object.entries(fields).forEach(([key, value]) =>
          payload.append(key, value == null ? "" : String(value)),
        );
        payload.append("image", image);
      }
      await onSave(product.id, payload);
      onClose();
    } catch (error) {
      setError(
        error.message === "API-fel (409)"
          ? "Produkten eller saldot har ändrats. Stäng rutan, uppdatera lagret och försök igen."
          : "Kunde inte uppdatera produkten. Kontrollera lagret innan du försöker igen.",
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
      <div className="fixed inset-0 flex items-center justify-center p-3 sm:p-5">
        <DialogPanel className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#FCD4DF] bg-white p-5 text-[#79536b] shadow-xl sm:p-6">
          <DialogTitle className="text-xl font-bold">
            Redigera produkt ♡
          </DialogTitle>
          <form className="mt-5 space-y-4" onSubmit={submit}>
            <div>
              <label
                htmlFor="edit-inv-name"
                className="mb-1.5 block text-sm font-semibold"
              >
                Produktnamn
              </label>
              <input
                id="edit-inv-name"
                className={field}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={saving}
              />
              {name.trim() !== product.name && (
                <p className="mt-1 text-xs text-[#986c84]">
                  Försäljningar matchas fortfarande mot produktnamnet. Använd
                  det nya namnet vid kommande försäljningar.
                </p>
              )}
            </div>
            {groupsAvailable && (
              <div>
                <label
                  htmlFor="edit-inv-group"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Produktgrupp
                </label>
                <select
                  id="edit-inv-group"
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                  disabled={saving}
                  className={field}
                >
                  <option value="">Ingen grupp (fristående)</option>
                  {variantGroups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-[#986c84]">
                  Välj ingen grupp för att göra varianten fristående.
                </p>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-inv-category"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Kategori
                </label>
                <select
                  id="edit-inv-category"
                  className={field}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  disabled={saving}
                >
                  <option value="">Välj kategori</option>
                  {categoryOptions.map((value) => (
                    <option key={value} value={value}>
                      {value}
                      {!inventoryCategories.includes(value)
                        ? " (tidigare)"
                        : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="edit-inv-maker"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Maker
                </label>
                <select
                  id="edit-inv-maker"
                  className={field}
                  value={maker}
                  onChange={(e) => setMaker(e.target.value)}
                  required
                  disabled={saving}
                >
                  <option value="">Välj maker</option>
                  {makerOptions.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="edit-inv-price"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Pris (kr)
                </label>
                <input
                  id="edit-inv-price"
                  className={field}
                  inputMode="decimal"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  disabled={saving}
                />
              </div>
              <div>
                <label
                  htmlFor="edit-inv-quantity"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Antal i lager
                </label>
                <input
                  id="edit-inv-quantity"
                  className={field}
                  inputMode="numeric"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                  disabled={saving}
                />
              </div>
            </div>
            {price && quantity && !values && (
              <p className="text-sm text-red-800">
                Ange ett giltigt pris och ett helt antal (0 eller mer).
              </p>
            )}
            <div>
              <label
                htmlFor="edit-inv-image"
                className="mb-2 block text-sm font-semibold"
              >
                Byt produktbild
              </label>
              <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl bg-[#fef2f6] p-3">
                {preview || product.image ? (
                  <img
                    src={preview || product.image}
                    alt="Produktbild"
                    className="h-20 w-20 shrink-0 rounded-lg bg-white object-contain"
                  />
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-white text-[#ae6b8c]">
                    <ImagePlus size={25} />
                  </div>
                )}
                <div className="min-w-0 flex-1 basis-40">
                  <input
                    id="edit-inv-image"
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={chooseImage}
                    disabled={saving}
                    className="block w-full text-sm file:mr-2 file:rounded-lg file:border-0 file:bg-white file:px-2 file:py-2 file:text-[#86546e]"
                  />
                  <p className="mt-1 text-xs">
                    Lämna tomt för att behålla nuvarande bild.
                  </p>
                </div>
              </div>
              {imageError && (
                <p role="alert" className="mt-1 text-sm text-red-800">
                  {imageError}
                </p>
              )}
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
                disabled={!canSave || saving}
              >
                <Heart size={16} /> {saving ? "Sparar…" : "Spara ändringar"}
              </button>
            </div>
          </form>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
