// Dagsvyn visar event och en gemensam checklista för hela datumet.
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  CalendarHeart,
  Check,
  ClipboardList,
  Heart,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import SalesLayout, {
  panel,
  primary,
  secondary,
} from "../components/sales/SalesLayout";
import { calendarLink, dayTitle } from "../components/calendar/calendarUtils";
import OwnerSelect from "../components/calendar/OwnerSelect";
import {
  assignTask,
  deleteEvent,
  getDayEvents,
  getDayTasks,
  removeDayTasks,
  removeTask,
  toggleTask,
} from "../components/calendar/calendarApi";

export default function CalendarDetailPage() {
  const { search } = useLocation();
  const { date } = useParams();
  const [events, setEvents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setMutationError("");
    setEvents([]);
    setTasks([]);
    Promise.all([getDayEvents(date), getDayTasks(date)])
      .then(([eventData, taskData]) => {
        if (!cancelled) {
          setEvents(eventData);
          setTasks(taskData);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Kunde inte hämta event och checklista.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [date, retry]);
  const title = dayTitle(date);
  useEffect(() => {
    document.title = `Pawsisters – ${title}`;
  }, [title]);
  const complete = tasks.filter((task) => task.completed).length;

  // När sista eventet tas bort får användaren bekräfta att dagens lista rensas.
  async function handleDeleteEvent(id) {
    const isLast = events.length === 1;
    const message = isLast
      ? "Ta bort det sista eventet? Alla uppgifter för dagen kommer också att tas bort."
      : "Vill du ta bort det här eventet?";
    if (busy || !window.confirm(message)) return;
    setBusy(true);
    setMutationError("");
    try {
      await deleteEvent(id);
      setEvents((previous) => previous.filter((event) => event.id !== id));
      // Tasks belong to the date, not the individual event. Preserve them if
      // any other event remains; retain the old cleanup when deleting the last.
      if (isLast) {
        try {
          await removeDayTasks(date);
          setTasks([]);
        } catch {
          setMutationError(
            "Eventet togs bort, men checklistan kunde inte rensas.",
          );
        }
      }
    } catch {
      setMutationError("Eventet kunde inte tas bort.");
    } finally {
      setBusy(false);
    }
  }

  // Uppdatera bara den rad som servern har bekräftat.
  async function updateTask(task, change) {
    if (busy) return;
    setBusy(true);
    setMutationError("");
    try {
      const updated = await change();
      if (!updated.task) throw new Error("Missing task");
      setTasks((previous) =>
        previous.map((item) =>
          item.task_id === task.task_id ? updated.task : item,
        ),
      );
    } catch {
      setMutationError("Uppgiften kunde inte uppdateras.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTask(task) {
    if (busy || !window.confirm("Vill du ta bort den här uppgiften?")) return;
    setBusy(true);
    setMutationError("");
    try {
      await removeTask(task.task_id);
      setTasks((previous) =>
        previous.filter((item) => item.task_id !== task.task_id),
      );
    } catch {
      setMutationError("Uppgiften kunde inte tas bort.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SalesLayout section="calendar">
      <Link
        to={search ? "/calendar" + search : calendarLink(date)}
        className={secondary + " mb-5"}
      >
        Tillbaka till kalendern
      </Link>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{title} ♡</h1>
          <p className="mt-2 text-sm text-[#986c84]">
            Event och checklista för dagen.
          </p>
        </div>
        <Link to={`/calendar/${date}/add-event${search}`} className={primary}>
          <Plus size={18} /> Nytt event
        </Link>
      </div>
      {loading ? (
        <p role="status" className={panel}>
          Laddar dagen…
        </p>
      ) : error ? (
        <div role="alert" className={panel}>
          <p>{error}</p>
          <button
            className={secondary + " mt-3"}
            onClick={() => setRetry((n) => n + 1)}
          >
            Försök igen
          </button>
        </div>
      ) : (
        <>
          {mutationError && (
            <p
              role="alert"
              className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-800"
            >
              {mutationError}
            </p>
          )}
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <section className={panel}>
              <div className="mb-4 flex items-center gap-2">
                <CalendarHeart size={21} className="text-[#F4538B]" />
                <h2 className="text-lg font-bold text-[#86546e]">
                  Dagens event
                </h2>
              </div>
              <div className="space-y-3">
                {events.length ? (
                  events.map((event) => (
                    <article
                      key={event.id}
                      className="rounded-2xl border border-[#f1dce6] bg-[#FEF2F6] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="min-w-0 break-words font-semibold text-[#79536b]">
                          {event.title}
                        </h3>
                        <Link
                          to={`/calendar/${date}/edit/${event.id}${search}`}
                          aria-label={`Redigera ${event.title}`}
                          className="ml-auto shrink-0 rounded-lg p-2 text-[#86546e] hover:bg-white"
                        >
                          <Pencil size={17} />
                        </Link>
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={`Ta bort event ${event.title}`}
                          onClick={() => handleDeleteEvent(event.id)}
                          className="shrink-0 rounded-lg p-2 text-[#986c84] hover:bg-white hover:text-[#b73165] disabled:opacity-40"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                      {event.description && (
                        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[#986c84]">
                          {event.description}
                        </p>
                      )}
                    </article>
                  ))
                ) : (
                  <div className="rounded-xl bg-[#FEF2F6] p-4 text-center text-sm text-[#986c84]">
                    Inga event inlagda ännu ♡
                  </div>
                )}
              </div>
            </section>

            <section className={panel}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-bold text-[#86546e]">
                  <ClipboardList size={21} className="text-[#76569f]" />{" "}
                  Checklista
                </h2>
                <Link to={`/add-task/${date}${search}`} className={secondary}>
                  <Plus size={16} /> Uppgift
                </Link>
              </div>
              <div className="mb-4 rounded-xl bg-[#e2f1e7] p-3 text-sm text-[#507e66]">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold">
                    <Heart size={16} /> {complete} av {tasks.length} klara
                  </span>
                  <span>
                    {tasks.length
                      ? Math.round((100 * complete) / tasks.length)
                      : 0}
                    %
                  </span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                  <div
                    className="h-full rounded-full bg-[#7cab90] transition-all"
                    style={{
                      width: `${tasks.length ? (100 * complete) / tasks.length : 0}%`,
                    }}
                  />
                </div>
              </div>
              <div className="divide-y divide-[#f1dce6] overflow-hidden rounded-xl border border-[#f1dce6]">
                {tasks.length ? (
                  tasks.map((task) => (
                    <div
                      key={task.task_id}
                      className="flex min-w-0 flex-wrap items-center gap-2 p-3"
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-label={task.task}
                        aria-checked={Boolean(task.completed)}
                        disabled={busy}
                        onClick={() =>
                          updateTask(task, () =>
                            toggleTask(task.task_id, !task.completed),
                          )
                        }
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition-colors ${task.completed ? "border-[#7cab90] bg-[#e2f1e7] text-[#507e66]" : "border-[#d990b3] bg-white"}`}
                      >
                        {task.completed && <Check size={18} />}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          updateTask(task, () =>
                            toggleTask(task.task_id, !task.completed),
                          )
                        }
                        className={`min-w-0 flex-1 basis-24 break-words text-left text-sm ${task.completed ? "text-[#986c84] line-through" : "font-medium text-[#79536b]"}`}
                      >
                        {task.task}
                      </button>
                      <OwnerSelect
                        label={`Ansvarig för ${task.task}`}
                        value={task.assignee}
                        disabled={busy}
                        onChange={(owner) =>
                          updateTask(task, () =>
                            assignTask(task.task_id, owner),
                          )
                        }
                      />
                      <button
                        type="button"
                        aria-label={`Ta bort uppgift ${task.task}`}
                        disabled={busy}
                        onClick={() => handleDeleteTask(task)}
                        className="shrink-0 rounded-lg p-2 text-[#986c84] hover:bg-[#FEF2F6] hover:text-[#b73165] disabled:opacity-40"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="p-5 text-center text-sm text-[#986c84]">
                    Inga uppgifter ännu ♡
                  </p>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </SalesLayout>
  );
}
