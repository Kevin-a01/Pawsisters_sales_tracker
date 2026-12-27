// Kalenderns startsida. Här väljer man period och öppnar en dags detaljer.
import { useEffect, useState } from "react";
import dayjs from "dayjs";
import {
  CalendarDays,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  Heart,
  Plus,
  Sparkles,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { getMonthlyNote, getPeriodEvents } from "./calendar/calendarApi";
import UpcomingEvents from "./calendar/UpcomingEvents";
import {
  monthDays,
  dateKey,
  eventsForDay,
  weekDays,
  weekStart,
} from "./calendar/calendarUtils";
import { panel, secondary } from "./sales/SalesLayout";

export default function Calender() {
  const [params, setParams] = useSearchParams();
  // URL:en sparar vyn så att Tillbaka och omladdning behåller perioden.
  const monthly = params.has("month");
  const requested = params.get("month") || params.get("week");
  const anchor =
    requested && dayjs(requested).isValid() ? dayjs(requested) : dayjs();
  const currentWeekStart = weekStart(anchor);
  const dates = monthly ? monthDays(anchor) : weekDays(anchor);
  const start = dateKey(dates[0]);
  const end = dateKey(dates.at(-1));
  const search = monthly ? "?month=" + dateKey(anchor) : "?week=" + start;
  const [todayKey, setTodayKey] = useState(() => dateKey(dayjs()));
  useEffect(() => {
    const timer = setInterval(() => setTodayKey(dateKey(dayjs())), 60000);
    return () => clearInterval(timer);
  }, []);
  const [events, setEvents] = useState([]);
  const [monthlyNote, setMonthlyNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    document.title = "Pawsisters – Kalender";
  }, []);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setEvents([]);
    getPeriodEvents(start, end)
      .then((data) => {
        if (!cancelled) setEvents(data);
      })
      .catch(() => {
        if (!cancelled) setError("Kunde inte hämta event för perioden.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [start, end, retry]);

  const year = anchor.year();
  const month = anchor.month() + 1;
  useEffect(() => {
    let cancelled = false;
    setMonthlyNote("");
    getMonthlyNote(year, month)
      .then((note) => {
        if (!cancelled) setMonthlyNote(note);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [year, month]);

  // Pilarna följer vald vy. Idag behåller vecko- eller månadsläget.
  const unit = monthly ? "month" : "week";
  function show(date, mode = unit) {
    setParams({ [mode]: dateKey(date) });
  }
  const inPeriod = dayjs(todayKey).isSame(
    anchor,
    monthly ? "month" : "isoWeek",
  );
  const focus = inPeriod ? dayjs(todayKey) : anchor;
  const periodEvents = events.filter(
    (event) => !monthly || dayjs(dateKey(event.date)).isSame(anchor, "month"),
  );
  const endDate = currentWeekStart.add(6, "day");
  const period =
    currentWeekStart.month() === endDate.month()
      ? `${currentWeekStart.format("D")}–${endDate.format("D MMMM YYYY")}`
      : `${currentWeekStart.format("D MMM")} – ${endDate.format("D MMM YYYY")}`;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#79536b]">
            Kalender ♡
          </h1>
          <p className="mt-2 text-sm text-[#986c84]">
            Planera era konvent och allt som behöver göras.
          </p>
        </div>
        <Link
          to={`/calendar/${todayKey}/add-event${search}`}
          className={secondary}
        >
          <Plus size={18} /> Nytt event idag
        </Link>
      </div>

      <section className={panel + " mb-5"}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-full items-center gap-3 sm:w-auto">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FCD4DF] text-[#a75e81]">
              <CalendarDays size={23} />
            </div>
            <div>
              <h2 className="text-xl capitalize font-bold text-[#86546e]">
                {monthly
                  ? anchor.format("MMMM YYYY")
                  : "Vecka " + currentWeekStart.isoWeek()}
              </h2>
              <p className="mt-1 text-sm text-[#986c84]">
                {monthly ? periodEvents.length + " event" : period}
              </p>
            </div>
          </div>
          <div
            className="flex rounded-xl bg-[#fef2f6] p-1"
            role="group"
            aria-label="Kalendervy"
          >
            {["week", "month"].map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={mode === unit}
                className={`rounded-lg px-4 py-2 text-sm font-semibold ${mode === unit ? "bg-[#fcd4df] text-[#79536b]" : "hover:bg-white"}`}
                onClick={() => show(focus, mode)}
              >
                {mode === "week" ? "Vecka" : "Månad"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={secondary}
              aria-label={monthly ? "Föregående månad" : "Föregående vecka"}
              onClick={() => show(anchor.add(-1, unit))}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className={secondary}
              disabled={inPeriod}
              onClick={() => show(dayjs(todayKey))}
            >
              Idag
            </button>
            <button
              type="button"
              className={secondary}
              aria-label={monthly ? "Nästa månad" : "Nästa vecka"}
              onClick={() => show(anchor.add(1, unit))}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800"
          >
            {error}{" "}
            <button
              type="button"
              onClick={() => setRetry((n) => n + 1)}
              className="underline"
            >
              Försök igen
            </button>
          </div>
        )}
        {/* Månadens kompakta rutnät visar antal på mobil och rubriker på större skärmar. */}
        {monthly ? (
          <div className="mt-5 grid grid-cols-7 gap-1 sm:gap-2">
            {["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"].map((label) => (
              <span key={label} className="text-center text-xs font-semibold">
                {label}
              </span>
            ))}
            {dates.map((day) => {
              const key = dateKey(day);
              const items = eventsForDay(events, key);
              const today = key === todayKey;
              return (
                <Link
                  key={key}
                  to={`/calendar/${key}${search}`}
                  aria-current={today ? "date" : undefined}
                  aria-label={`${day.format("dddd D MMMM")}, ${items.length} event`}
                  className={`flex min-h-16 min-w-0 flex-col items-center gap-1 rounded-xl border py-2 text-sm hover:border-[#c54477] sm:min-h-24 sm:items-start sm:px-2 ${today ? "border-[#c54477] bg-[#fef2f6] font-bold" : day.isSame(anchor, "month") ? "border-[#f1dce6]" : "border-transparent bg-[#faf7f9] text-[#986c84]"}`}
                >
                  <span>{day.date()}</span>
                  {items.length > 0 && (
                    <>
                      <span className="rounded-full bg-[#eae1fa] px-2 text-xs text-[#644589] sm:hidden">
                        {items.length}
                      </span>
                      <span className="hidden w-full truncate rounded-md bg-[#eae1fa] p-1 text-xs text-[#644589] sm:block">
                        {items[0].title}
                      </span>
                      {items.length > 1 && (
                        <span className="hidden text-xs sm:block">
                          +{items.length - 1} till
                        </span>
                      )}
                    </>
                  )}
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {dates.map((day) => {
              const key = dateKey(day);
              const dayEvents = eventsForDay(events, key);
              const today = key === todayKey;
              return (
                <Link
                  key={key}
                  to={`/calendar/${key}${search}`}
                  aria-label={`${day.format("dddd D MMMM")}, ${dayEvents.length} event`}
                  aria-current={today ? "date" : undefined}
                  className={`group flex min-h-44 min-w-0 flex-col rounded-2xl border p-3 transition-colors hover:border-[#d99ab8] ${today ? "border-[#F4538B] bg-[#FEF2F6]" : "border-[#f1dce6] bg-white hover:bg-[#FEF2F6]/60"}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold capitalize text-[#986c84]">
                      {day.format("ddd")}
                    </span>
                    {today && (
                      <span className="rounded-full bg-[#FCD4DF] px-2 py-0.5 text-xs font-semibold text-[#86546e]">
                        Idag
                      </span>
                    )}
                  </div>
                  <span className="mt-2 text-2xl font-bold text-[#79536b]">
                    {day.format("D")}
                  </span>
                  <span className="text-xs capitalize text-[#986c84]">
                    {day.format("MMM")}
                  </span>
                  <div className="mt-3 space-y-2">
                    {dayEvents.slice(0, 2).map((event) => (
                      <div
                        key={event.id}
                        className="rounded-lg bg-[#eae1fa] p-2 text-xs font-medium text-[#76569f]"
                      >
                        <span className="line-clamp-2 break-words">
                          {event.title}
                        </span>
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <p className="text-xs text-[#986c84]">
                        +{dayEvents.length - 2} event
                      </p>
                    )}
                    {!loading && !error && !dayEvents.length && (
                      <span className="flex items-center gap-1 text-xs text-[#986c84]">
                        <Plus size={13} /> Lägg till
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        {loading && (
          <p role="status" className="mt-4 text-center text-sm text-[#986c84]">
            Laddar event för perioden…
          </p>
        )}
      </section>

      <UpcomingEvents today={todayKey} search={search} />
      <section className={panel}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#86546e]">
            <Heart size={20} className="text-[#F4538B]" />{" "}
            {monthly ? "Månadens event" : "Veckonotis"}
          </h2>
          <span className="rounded-full bg-[#FCD4DF] px-3 py-1 text-xs font-semibold text-[#86546e]">
            {periodEvents.length} event
          </span>
        </div>
        {loading || error ? (
          <p className="text-sm text-[#986c84]">
            {loading ? "Laddar…" : "Notiser kunde inte hämtas."}
          </p>
        ) : periodEvents.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {[...periodEvents]
              .sort((a, b) => dateKey(a.date).localeCompare(dateKey(b.date)))
              .map((event) => (
                <Link
                  key={event.id}
                  to={`/calendar/${dateKey(event.date)}${search}`}
                  className="flex items-start gap-3 rounded-xl border border-[#f1dce6] bg-[#FEF2F6] p-3 hover:border-[#d99ab8]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#a75e81]">
                    <CalendarHeart size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold text-[#79536b]">
                      {event.title}
                    </p>
                    <p className="mt-1 text-xs capitalize text-[#986c84]">
                      {dayjs(dateKey(event.date)).format("dddd D MMMM")}
                    </p>
                    {event.description && (
                      <p className="mt-2 line-clamp-2 break-words text-sm text-[#986c84]">
                        {event.description}
                      </p>
                    )}
                  </div>
                  <ChevronRight
                    className="mt-1 shrink-0 text-[#b4879e]"
                    size={17}
                  />
                </Link>
              ))}
          </div>
        ) : (
          <div className="rounded-xl bg-[#FEF2F6] p-4 text-sm text-[#986c84]">
            Ingen notering denna {monthly ? "månad" : "vecka"} ♡
          </div>
        )}
      </section>
      {monthlyNote && (
        <section className={panel + " mt-5"}>
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#86546e]">
            <Sparkles size={20} className="text-[#76569f]" /> Månadsnotis
          </h2>
          <p className="mt-3 whitespace-pre-wrap break-words text-sm text-[#986c84]">
            {monthlyNote}
          </p>
        </section>
      )}
    </>
  );
}
