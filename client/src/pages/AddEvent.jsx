import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CalendarHeart, Heart } from "lucide-react";
import SalesLayout, { field, panel, primary, secondary } from "../components/sales/SalesLayout";
import { createEvent } from "../components/calendar/calendarApi";
import { dayTitle } from "../components/calendar/calendarUtils";

export default function AddEvent() {
  const { date } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      await createEvent({date, title: title.trim(), description: description.trim()});
      navigate(`/calendar/${date}`);
    } catch { setError("Kunde inte spara eventet. Försök igen."); }
    finally { setSaving(false); }
  }

  return <SalesLayout section="calendar">
    <div className="mx-auto max-w-xl">
      <Link to={`/calendar/${date}`} className={secondary + " mb-5"}>Tillbaka till dagen</Link>
      <section className={panel}>
        <div className="mb-5 flex items-center gap-3"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FCD4DF] text-[#a75e81]"><CalendarHeart size={23}/></div><div><h1 className="text-xl font-bold text-[#86546e]">Nytt event ♡</h1><p className="mt-1 text-sm text-[#986c84]">{dayTitle(date)}</p></div></div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div><label htmlFor="event-title" className="mb-1.5 block text-sm font-semibold">Eventets namn</label><input id="event-title" className={field} value={title} onChange={e => setTitle(e.target.value)} placeholder="T.ex. Artist Alley" required/></div>
          <div><label htmlFor="event-description" className="mb-1.5 block text-sm font-semibold">Beskrivning</label><textarea rows={5} id="event-description" className={field + " resize-y"} value={description} onChange={e => setDescription(e.target.value)} placeholder="Vad behöver ni komma ihåg?"/></div>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <button type="submit" className={primary + " w-full"} disabled={saving || !title.trim()}><Heart size={17}/> {saving ? "Sparar…" : "Spara event"}</button>
        </form>
      </section>
    </div>
  </SalesLayout>;
}
