import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ClipboardList, Heart } from "lucide-react";
import SalesLayout, { field, panel, primary, secondary } from "../components/sales/SalesLayout";
import { createTask } from "../components/calendar/calendarApi";
import { dayTitle } from "../components/calendar/calendarUtils";

export default function AddTask() {
  const { date } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!task.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      await createTask({task: task.trim(), date});
      navigate(`/calendar/${date}`);
    } catch { setError("Kunde inte spara uppgiften. Försök igen."); }
    finally { setSaving(false); }
  }

  return <SalesLayout section="calendar">
    <div className="mx-auto max-w-xl">
      <Link to={`/calendar/${date}`} className={secondary + " mb-5"}>Tillbaka till dagen</Link>
      <section className={panel}>
        <div className="mb-5 flex items-center gap-3"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#eae1fa] text-[#76569f]"><ClipboardList size={23}/></div><div><h1 className="text-xl font-bold text-[#86546e]">Ny uppgift ♡</h1><p className="mt-1 text-sm text-[#986c84]">{dayTitle(date)}</p></div></div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div><label htmlFor="task" className="mb-1.5 block text-sm font-semibold">Uppgift</label><input id="task" className={field} value={task} onChange={e => setTask(e.target.value)} placeholder="T.ex. Packa stickers" required/></div>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <button type="submit" className={primary + " w-full"} disabled={saving || !task.trim()}><Heart size={17}/> {saving ? "Sparar…" : "Lägg till uppgift"}</button>
        </form>
      </section>
    </div>
  </SalesLayout>;
}
