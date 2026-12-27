// Kommande event räknas alltid från idag, även när man bläddrar bakåt i kalendern.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import { CalendarHeart } from "lucide-react";
import { getUpcoming } from "./calendarApi";
import { countdown, dateKey } from "./calendarUtils";
import { panel } from "../sales/SalesLayout";

export default function UpcomingEvents({ today, search }) {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(false);
    setEvents(null);
    getUpcoming(today)
      .then((data) => {
        if (!cancelled) setEvents(data);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [today, retry]);

  return (
    <section className={panel + " mb-5"}>
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-[#86546e]">
        <CalendarHeart size={20} className="text-[#c54477]" /> Kommande event
      </h2>
      {error ? (
        <p role="alert">
          Kunde inte hämta kommande event.{" "}
          <button className="underline" onClick={() => setRetry((n) => n + 1)}>
            Försök igen
          </button>
        </p>
      ) : !events ? (
        <p role="status">Laddar…</p>
      ) : !events.length ? (
        <p className="text-sm">Inga kommande event ännu.</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-3">
          {events.map((event) => (
            <Link
              key={event.id}
              to={`/calendar/${dateKey(event.date)}${search}`}
              className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#fef2f6] p-3 hover:bg-[#fce5ed]"
            >
              <time
                dateTime={dateKey(event.date)}
                className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-white py-2 text-xs uppercase"
              >
                <strong className="text-xl">
                  {dayjs(dateKey(event.date)).format("D")}
                </strong>
                {dayjs(dateKey(event.date)).format("MMM")}
              </time>
              <span className="min-w-0">
                <strong className="line-clamp-2 break-words">
                  {event.title}
                </strong>
                <span className="text-sm text-[#86546e]">
                  {countdown(event.date, today)}
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
