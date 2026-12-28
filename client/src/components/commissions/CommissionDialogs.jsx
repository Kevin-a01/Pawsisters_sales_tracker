// Dialoger för att skapa, läsa, redigera och säkert ändra status.
import { createElement, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import {
  Archive,
  CheckCircle2,
  Flower2,
  Heart,
  HeartHandshake,
  Pencil,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { field, primary, secondary } from "../sales/SalesLayout";
import { money } from "../sales/salesUtils";
import CommissionMakerBadge from "./CommissionMakerBadge";
import { commissionDate, parseCommissionPrice } from "./commissionUtils";

function Modal({ title, children, onClose, saving = false }) {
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
          <div className="flex items-start justify-between gap-3">
            <DialogTitle className="min-w-0 break-words text-xl font-bold text-[#86546e]">
              {title}
            </DialogTitle>
            <button
              type="button"
              className={secondary + " !p-2"}
              disabled={saving}
              onClick={onClose}
              aria-label="Stäng dialog"
            >
              <X size={18} />
            </button>
          </div>
          {children}
        </DialogPanel>
      </div>
    </Dialog>
  );
}

const makers = [
  {
    name: "T",
    Icon: Sparkles,
    color: "text-[#76569f]",
    active: "border-[#9677bf] bg-[#eae1fa]",
  },
  {
    name: "M",
    Icon: Flower2,
    color: "text-[#99653d]",
    active: "border-[#bd946f] bg-[#fcebdc]",
  },
  {
    name: "T-M",
    Icon: HeartHandshake,
    color: "text-[#426f58]",
    active: "border-[#7aaf91] bg-[#e2f1e7]",
  },
];

const mutationError = (error) =>
  error.status === 409
    ? "Beställningen har ändrats av någon annan eller saknas. Stäng rutan och uppdatera listan."
    : "Åtgärden kunde inte genomföras. Uppdatera listan innan du försöker igen.";

export function CommissionFormDialog({ item, onSave, onClose }) {
  const [title, setTitle] = useState(item?.title || "");
  const [description, setDescription] = useState(item?.description || "");
  const [price, setPrice] = useState(String(item?.price ?? ""));
  const [maker, setMaker] = useState(item?.maker || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const amount = parseCommissionPrice(price);
  const canSave =
    !saving &&
    title.trim() &&
    title.trim().length <= 160 &&
    description.length <= 4000 &&
    amount !== null &&
    maker;

  async function submit(event) {
    event.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError("");
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        price: amount,
        maker,
      });
    } catch (err) {
      setError(mutationError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={item ? "Redigera commission ♡" : "Ny commission ♡"}
      saving={saving}
      onClose={onClose}
    >
      <form className="mt-5 space-y-4" onSubmit={submit}>
        <div>
          <label
            htmlFor="commission-title"
            className="mb-1.5 block text-sm font-semibold"
          >
            Vad är det för commission?
          </label>
          <input
            id="commission-title"
            className={field}
            placeholder="T.ex. Specialbeställd virkad katt"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={160}
            disabled={saving}
            required
          />
        </div>
        <div>
          <label
            htmlFor="commission-description"
            className="mb-1.5 block text-sm font-semibold"
          >
            Beskrivning (valfritt)
          </label>
          <textarea
            id="commission-description"
            className={field + " resize-y"}
            rows={4}
            placeholder="Färger, storlek eller andra önskemål..."
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={4000}
            disabled={saving}
          />
        </div>
        <div>
          <label
            htmlFor="commission-price"
            className="mb-1.5 block text-sm font-semibold"
          >
            Pris (kr)
          </label>
          <input
            id="commission-price"
            className={field}
            inputMode="decimal"
            placeholder="0"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            disabled={saving}
            required
          />
          {price && amount === null && (
            <p className="mt-1 text-xs text-red-800">
              Ange ett giltigt pris (0 eller mer, högst två decimaler).
            </p>
          )}
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">
            Vem ska göra den?
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {makers.map(({ name, Icon, color, active }) => (
              <button
                key={name}
                type="button"
                aria-pressed={maker === name}
                disabled={saving}
                onClick={() => setMaker(name)}
                className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl border-2 p-3 font-semibold ${color} ${maker === name ? active : "border-[#f6e5ed] bg-white hover:bg-[#fef2f6]"}`}
              >
                {createElement(Icon, { size: 22, "aria-hidden": true })}
                {name}
              </button>
            ))}
          </div>
        </fieldset>
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-[#f4e8ee] pt-4">
          <button
            type="button"
            className={secondary}
            onClick={onClose}
            disabled={saving}
          >
            Avbryt
          </button>
          <button type="submit" className={primary} disabled={!canSave}>
            <Heart size={16} />
            {saving ? "Sparar…" : item ? "Spara ändringar" : "Skapa commission"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function CommissionDetailDialog({ item, onClose, onEdit, onAction }) {
  const archived = Boolean(item.archived_at);
  return (
    <Modal title={item.title + " ♡"} onClose={onClose}>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <CommissionMakerBadge maker={item.maker} />
        <span
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${archived ? "bg-[#e2f1e7] text-[#426f58]" : "bg-[#fef2f6] text-[#986c84]"}`}
        >
          {archived ? "Lagrad" : "Pågående"}
        </span>
      </div>
      <div className="mt-4 rounded-xl bg-[#fef2f6] p-4">
        <p className="text-xs font-medium text-[#986c84]">Pris</p>
        <p className="mt-1 break-words text-2xl font-bold text-[#86546e]">
          {money(Number(item.price))}
        </p>
      </div>
      <h3 className="mt-4 text-sm font-semibold">Beskrivning</h3>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#986c84]">
        {item.description || "Ingen beskrivning."}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#f4e8ee] pt-4 text-sm">
        <div>
          <dt className="text-xs text-[#986c84]">Skapad</dt>
          <dd className="mt-1 font-semibold">
            {commissionDate(item.created_at)}
          </dd>
        </div>
        {archived && (
          <div>
            <dt className="text-xs text-[#986c84]">Lagrad</dt>
            <dd className="mt-1 font-semibold">
              {commissionDate(item.archived_at)}
            </dd>
          </div>
        )}
      </dl>
      <div className="mt-5 flex flex-wrap justify-between gap-2">
        {archived ? (
          <button
            className={secondary}
            type="button"
            onClick={() => onAction("restore", item)}
          >
            <RotateCcw size={17} /> Återställ till pågående
          </button>
        ) : (
          <>
            <button
              type="button"
              className={secondary + " text-[#a75e81]"}
              onClick={() => onAction("delete", item)}
            >
              <Trash2 size={16} /> Ta bort
            </button>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={secondary}
                onClick={() => onEdit(item)}
              >
                <Pencil size={16} /> Redigera
              </button>
              <button
                type="button"
                className={primary}
                onClick={() => onAction("archive", item)}
              >
                <CheckCircle2 size={16} /> Klar &amp; lagra
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

const actionOptions = {
  archive: {
    title: "Lagra commission?",
    label: "Lagra",
    Icon: Archive,
    description:
      "Beställningen flyttas till Lagrade när den är färdig. Ingen konventsförsäljning registreras automatiskt.",
  },
  restore: {
    title: "Återställ commission?",
    label: "Återställ",
    Icon: RotateCcw,
    description:
      "Beställningen visas under Pågående igen. Du kan lagra den på nytt när den är klar.",
  },
  delete: {
    title: "Ta bort commission?",
    label: "Ta bort",
    Icon: Trash2,
    description: "Beställningen raderas permanent. Detta går inte att ångra.",
  },
};

export function CommissionActionDialog({ action, item, onConfirm, onClose }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { title, label, Icon, description } = actionOptions[action];
  async function confirm() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await onConfirm();
    } catch (err) {
      setError(mutationError(err));
    } finally {
      setSaving(false);
    }
  }
  return (
    <Modal title={title} onClose={onClose} saving={saving}>
      <p className="mt-4 break-words font-semibold">
        {item.title} · {money(Number(item.price))}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-[#986c84]">
        {description}
      </p>
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          className={secondary}
          onClick={onClose}
          disabled={saving}
        >
          Avbryt
        </button>
        <button
          type="button"
          className={primary}
          disabled={saving}
          onClick={confirm}
        >
          {createElement(Icon, { size: 17, "aria-hidden": true })}
          {saving ? "Sparar…" : label}
        </button>
      </div>
    </Modal>
  );
}
