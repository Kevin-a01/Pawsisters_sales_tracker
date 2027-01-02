// Formulär för både nya och befintliga utgifter samt bekräftelse före borttagning.
import { useRef, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { Heart, Trash2, X } from "lucide-react";
import { field, primary, secondary } from "../sales/SalesLayout";
import { money } from "../sales/salesUtils";
import { dateKey } from "../calendar/calendarUtils";
import { expenseMakers, parseExpenseAmount } from "./expenseUtils";

export default function ExpenseDialog({
  item,
  deleting,
  onClose,
  onSave,
  onDelete,
}) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [amount, setAmount] = useState(String(item?.amount ?? ""));
  const [date, setDate] = useState(item?.expense_date ?? dateKey(new Date()));
  const [maker, setMaker] = useState(item?.maker ?? "");
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const parsedAmount = parseExpenseAmount(amount);
  const canSave = title.trim() && date && parsedAmount !== null;

  async function submit(event) {
    event.preventDefault();
    if (lock.current || (!deleting && !canSave)) return;
    lock.current = true;
    setSaving(true);
    setError("");
    try {
      if (deleting) await onDelete(item);
      else
        await onSave(
          {
            title: title.trim(),
            amount: parsedAmount,
            expense_date: date,
            maker: maker || null,
            notes: notes.trim(),
          },
          item,
        );
    } catch (err) {
      setError(
        err.status === 409
          ? "Utgiften har ändrats eller saknas. Stäng rutan och uppdatera listan."
          : err.status === 400
            ? "Kontrollera namn, belopp, datum och maker."
            : "Kunde inte spara ändringen. Uppdatera listan innan du försöker igen.",
      );
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      onClose={() => !lock.current && onClose()}
      className="fixed inset-0 z-50"
    >
      <div
        className="fixed inset-0 bg-[#79536b]/30 backdrop-blur-sm"
        aria-hidden="true"
      />
      <div className="fixed inset-0 flex items-center justify-center p-3 sm:p-5">
        <DialogPanel className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#FCD4DF] bg-white p-5 text-[#79536b] shadow-xl sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <DialogTitle className="text-xl font-bold text-[#86546e]">
              {deleting
                ? "Ta bort utgift?"
                : item
                  ? "Redigera utgift ♡"
                  : "Ny utgift ♡"}
            </DialogTitle>
            <button
              type="button"
              className={secondary + " !p-2"}
              onClick={onClose}
              disabled={saving}
              aria-label="Stäng dialog"
            >
              <X size={18} />
            </button>
          </div>
          <form onSubmit={submit} className="mt-5 space-y-4">
            {deleting ? (
              <p className="break-words text-sm">
                Vill du ta bort <strong>{item.title}</strong> (
                {money(item.amount)})? Det går inte att ångra.
              </p>
            ) : (
              <>
                <label className="block text-sm font-semibold">
                  Vad gäller utgiften?
                  <input
                    className={field + " mt-1.5 font-normal"}
                    placeholder="T.ex. garn eller bordsavgift"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={160}
                    required
                    disabled={saving}
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block min-w-0 text-sm font-semibold">
                    Belopp (kr)
                    <input
                      className={field + " mt-1.5 font-normal"}
                      placeholder="0,00"
                      inputMode="decimal"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                      disabled={saving}
                    />
                  </label>
                  <label className="block min-w-0 text-sm font-semibold">
                    Datum
                    <input
                      type="date"
                      className={
                        field +
                        " mt-1.5 min-w-0 max-w-full box-border font-normal"
                      }
                      min="0001-01-01"
                      max="9999-12-31"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      disabled={saving}
                    />
                  </label>
                </div>
                {amount && parsedAmount === null && (
                  <p className="text-xs text-[#963d62]">
                    Ange ett belopp över 0 kr med högst två decimaler.
                  </p>
                )}
                <fieldset disabled={saving}>
                  <legend className="mb-1.5 text-sm font-semibold">
                    Maker (valfritt)
                  </legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {["", ...expenseMakers].map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={maker === value}
                        onClick={() => setMaker(value)}
                        className={
                          secondary +
                          (maker === value
                            ? " !border-[#d99ab8] !bg-[#FCD4DF]"
                            : "")
                        }
                      >
                        {value || "Ingen"}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="block text-sm font-semibold">
                  Anteckning (valfritt)
                  <textarea
                    rows={3}
                    className={field + " mt-1.5 resize-y font-normal"}
                    placeholder="T.ex. vilket konvent utgiften gäller"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    maxLength={1000}
                    disabled={saving}
                  />
                </label>
              </>
            )}
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-[#fbe6ec] p-3 text-sm text-[#963d62]"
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
                className={primary + (deleting ? " !bg-[#a93663]" : "")}
                disabled={saving || (!deleting && !canSave)}
              >
                {deleting ? <Trash2 size={17} /> : <Heart size={17} />}
                {saving
                  ? "Sparar…"
                  : deleting
                    ? "Ta bort utgift"
                    : "Spara utgift"}
              </button>
            </div>
          </form>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
