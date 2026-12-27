// Samma val används när uppgiften skapas och direkt i dagens checklista.
const colors = {
  T: "bg-[#fcd4df] text-[#803b5b]",
  M: "bg-[#eae1fa] text-[#644589]",
  "T-M": "bg-[#e2f1e7] text-[#37664d]",
};

export default function OwnerSelect({
  value,
  onChange,
  disabled,
  label = "Ansvarig",
}) {
  return (
    <select
      aria-label={label}
      disabled={disabled}
      value={value || ""}
      onChange={(event) => onChange(event.target.value || null)}
      className={`max-w-full rounded-xl px-2 py-2 text-sm font-medium disabled:opacity-60 ${colors[value] || "bg-[#fef2f6] text-[#79536b]"}`}
    >
      <option value="">Ej tilldelad</option>
      <option>T</option>
      <option>M</option>
      <option value="T-M">T-M</option>
    </select>
  );
}
