// Gemensamt formulär för att skapa och redigera event. URL:ens eventId avgör läget.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { CalendarHeart, Heart } from "lucide-react";
import SalesLayout, {
  field,
  panel,
  primary,
  secondary,
} from "../components/sales/SalesLayout";
import {
  createEvent,
  editEvent,
  getDayEvents,
} from "../components/calendar/calendarApi";
import { dayTitle } from "../components/calendar/calendarUtils";

export default function AddEvent() {
  const { date, eventId } = useParams();
  const { search } = useLocation();
  const [selectedDate, setSelectedDate] = useState(date);
  const [ready, setReady] = useState(!eventId);
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Hämta originalet även när redigeringslänken öppnas direkt eller sidan laddas om.
  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    getDayEvents(date)
      .then((events) => {
        if (cancelled) return;
        const event = events.find((item) => String(item.id) === eventId);
        if (!event) return setError("Eventet har flyttats eller tagits bort.");
        setTitle(event.title);
        setDescription(event.description || "");
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setError("Kunde inte hämta eventet.");
      });
    return () => {
      cancelled = true;
    };
  }, [date, eventId]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!ready || !selectedDate || !title.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const data = {
        date: selectedDate,
        title: title.trim(),
        description: description.trim(),
      };
      if (eventId) await editEvent(eventId, data);
      else await createEvent(data);
      navigate(`/calendar/${selectedDate}${search}`, { replace: true });
    } catch {
      setError("Kunde inte spara eventet. Försök igen.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SalesLayout section="calendar">
      <div className="mx-auto max-w-xl">
        <Link to={`/calendar/${date}${search}`} className={secondary + " mb-5"}>
          Tillbaka till dagen
        </Link>
        <section className={panel}>
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FCD4DF] text-[#a75e81]">
              <CalendarHeart size={23} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#86546e]">
                {eventId ? "Redigera event" : "Nytt event"} ♡
              </h1>
              <p className="mt-1 text-sm text-[#986c84]">
                {dayTitle(selectedDate || date)}
              </p>
            </div>
          </div>
          {!ready && <p role="status">{error || "Hämtar event…"}</p>}
          {ready && (
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="">
                <label
                  htmlFor="event-date"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Datum
                </label>
                <input
                  id="event-date"
                  type="date"
                  className={
                    field +
                    "block min-w-0 max-w-full box-border appearance-none"
                  }
                  required
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
                {eventId && selectedDate !== date && (
                  <p className="mt-2 text-sm">
                    Checklistan ligger kvar på ursprungsdagen.
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="event-title"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Eventets namn
                </label>
                <input
                  id="event-title"
                  className={field}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="T.ex. Artist Alley"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="event-description"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Beskrivning
                </label>
                <textarea
                  rows={5}
                  id="event-description"
                  className={field + " resize-y"}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Vad behöver ni komma ihåg?"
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
              <button
                type="submit"
                className={primary + " w-full"}
                disabled={saving || !title.trim()}
              >
                <Heart size={17} /> {saving ? "Sparar…" : "Spara event"}
              </button>
            </form>
          )}
        </section>
      </div>
    </SalesLayout>
  );
}
