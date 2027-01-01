// Widgetarnas innehåll och länkar. Ändra kortens utseende här.
import { createElement } from "react";
import { Link } from "react-router-dom";
import DashboardWidgetGrid from "./DashboardWidgetGrid";
import dayjs from "dayjs";
import {
  Archive,
  ArrowRight,
  CalendarHeart,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  CreditCard,
  UsersRound,
  Heart,
  LayoutDashboard,
  ListChecks,
  Package,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { panel, primary } from "../sales/SalesLayout";
import {
  countdown,
  dateKey,
  dayTitle,
  weekStart,
} from "../calendar/calendarUtils";
import { lowStockLimit } from "../inventory/inventoryUtils";
import { saleInventoryLabel } from "../sales/salesInventoryUtils";
import { money, sumSales } from "../sales/salesUtils";

const calendarDay = (date) =>
  "/calendar/" + dateKey(date) + "?week=" + dateKey(weekStart(date));
const smallLink =
  "inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[#9b416b] hover:underline";

function SectionHeading({ icon, title, to, linkText }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 font-bold text-[#86546e]">
        {createElement(icon, {
          size: 19,
          className: "shrink-0 text-[#a75e81]",
          "aria-hidden": true,
        })}
        {title}
      </h2>
      {to && (
        <Link className={smallLink} to={to}>
          {linkText} <ChevronRight size={16} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

function Resource({ resource, onRetry, children }) {
  if (resource.status === "loading")
    return (
      <p role="status" className="py-4 text-sm text-[#986c84]">
        Laddar…
      </p>
    );
  if (resource.status === "error")
    return (
      <div
        role="alert"
        className="rounded-xl bg-red-50 p-3 text-sm text-red-800"
      >
        Kunde inte hämta informationen.{" "}
        <button
          type="button"
          className="font-semibold underline"
          onClick={onRetry}
        >
          Försök igen
        </button>
      </div>
    );
  return children(resource.value);
}

function DateBadge({ date, large = false }) {
  const key = dateKey(date);
  return (
    <time
      dateTime={key}
      className={
        "flex shrink-0 flex-col items-center justify-center rounded-xl bg-white px-2 py-2 text-[#86546e] " +
        (large
          ? "h-20 w-20 border border-[#FCD4DF]"
          : "h-12 w-12 border border-[#FCD4DF]")
      }
    >
      <strong
        className={large ? "text-3xl leading-tight" : "text-lg leading-tight"}
      >
        {dayjs(key).format("D")}
      </strong>
      <span className="text-xs uppercase">{dayjs(key).format("MMM")}</span>
    </time>
  );
}

function MakerBadge({ maker }) {
  const color =
    maker === "T"
      ? "bg-[#eae1fa] text-[#76569f]"
      : maker === "M"
        ? "bg-[#fcebdc] text-[#89532d]"
        : "bg-[#e2f1e7] text-[#426f58]";
  return (
    <span
      className={"shrink-0 rounded-md px-2 py-1 text-xs font-semibold " + color}
    >
      {maker || "–"}
    </span>
  );
}

// Befintliga kort återanvänds utan ändringar i deras API-anrop.
export default function DashboardWidgets({
  heading,
  headerActions,
  data,
  refresh,
  today,
  nextEvent,
  nextDate,
  actions,
}) {
  const widgets = {
    events: (
      <section className={panel}>
        <SectionHeading
          icon={CalendarHeart}
          title="Kommande event"
          to="/calendar"
          linkText="Kalender"
        />
        <Resource resource={data.events} onRetry={refresh}>
          {(events) =>
            !events.length ? (
              <div className="rounded-2xl bg-[#FEF2F6] p-5">
                <p className="font-semibold text-[#86546e]">
                  Inga kommande event ännu.
                </p>
                <Link to={actions[1].to} className={smallLink + " mt-3"}>
                  <Plus size={16} /> Lägg till event
                </Link>
              </div>
            ) : (
              <>
                <Link
                  to={calendarDay(events[0].date)}
                  className="flex min-w-0 items-center gap-4 rounded-2xl bg-[#FCD4DF] p-4 hover:bg-[#f8c5d5] sm:p-5"
                >
                  <DateBadge date={events[0].date} large />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#86546e]">
                      {countdown(events[0].date, today)}
                    </p>
                    <h3 className="mt-1 break-words text-xl font-bold text-[#79536b]">
                      {events[0].title}
                    </h3>
                    <p className="mt-1 text-sm text-[#86546e]">
                      {dayTitle(dateKey(events[0].date))}
                    </p>
                  </div>
                  <ChevronRight
                    className="shrink-0 text-[#86546e]"
                    size={20}
                    aria-hidden="true"
                  />
                </Link>
                {events.length > 1 && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {events.slice(1).map((event) => (
                      <Link
                        key={event.id}
                        to={calendarDay(event.date)}
                        className="flex min-w-0 items-center gap-3 rounded-xl bg-[#FEF2F6] p-3 hover:bg-[#fce5ed]"
                      >
                        <DateBadge date={event.date} />
                        <div className="min-w-0">
                          <p className="break-words text-sm font-semibold">
                            {event.title}
                          </p>
                          <p className="mt-1 text-xs text-[#986c84]">
                            {countdown(event.date, today)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </>
            )
          }
        </Resource>
      </section>
    ),
    sales: (
      <section className={panel + " flex flex-col"}>
        <SectionHeading icon={ShoppingBag} title="Aktiv försäljning" />
        <Resource resource={data.sales} onRetry={refresh}>
          {(sales) =>
            sales.active.length || sales.count ? (
              <>
                <div className="rounded-2xl bg-[#e2f1e7] p-4 text-[#426f58]">
                  <p className="text-xs font-semibold">Ej lagrad försäljning</p>
                  <p className="mt-1 break-words text-3xl font-bold tabular-nums">
                    {money(sales.total)}
                  </p>
                  <p className="mt-1 text-sm">{sales.count} sålda produkter</p>
                </div>
                <div className="mt-3 space-y-2 text-sm">
                  {sales.active.slice(0, 3).map((con) => (
                    <div
                      key={con.id}
                      className="flex items-start justify-between gap-2"
                    >
                      <span className="min-w-0 break-words font-medium">
                        {con.title}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">
                        {money(sumSales(con.sales))}
                      </span>
                    </div>
                  ))}
                  {sales.active.length > 3 && (
                    <p className="text-xs text-[#986c84]">
                      + {sales.active.length - 3} aktiva konvent
                    </p>
                  )}
                  {sales.otherCount > 0 && (
                    <div className="flex justify-between gap-2">
                      <span className="min-w-0 text-[#986c84]">
                        Utan matchande aktivt konvent ({sales.otherCount})
                      </span>
                      <strong className="shrink-0 tabular-nums">
                        {money(sales.otherTotal)}
                      </strong>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="rounded-2xl bg-[#FEF2F6] p-5">
                <Heart
                  size={25}
                  className="mb-2 text-[#c54477]"
                  aria-hidden="true"
                />
                <p className="font-semibold text-[#86546e]">
                  Ingen aktiv försäljning
                </p>
                <p className="mt-1 text-sm text-[#986c84]">
                  Registrera försäljning när ni är på nästa konvent.
                </p>
              </div>
            )
          }
        </Resource>
        <div className="mt-auto pt-4">
          <Link to="/sales-tracker" className={primary + " w-full"}>
            <ShoppingBag size={18} /> Till försäljningen{" "}
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    ),
    commissions: (
      <section className={panel}>
        <SectionHeading
          icon={ClipboardList}
          title="Commissions"
          to="/commissions"
          linkText="Visa alla"
        />
        <Resource resource={data.commissions} onRetry={refresh}>
          {(commissions) => (
            <>
              <div className="flex flex-wrap items-end justify-between gap-2 rounded-xl bg-[#eae1fa] p-3 text-[#76569f]">
                <div>
                  <p className="text-xs font-medium">Pågående</p>
                  <p className="text-2xl font-bold">{commissions.count} st</p>
                </div>
                <div className="min-w-0 text-right">
                  <p className="text-xs font-medium">Beställningsvärde</p>
                  <p className="break-words text-lg font-bold">
                    {money(commissions.total)}
                  </p>
                </div>
              </div>
              {commissions.recent.length ? (
                <ul className="mt-3 divide-y divide-[#f4e8ee]">
                  {commissions.recent.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-sm"
                    >
                      <span className="min-w-0 break-words font-medium">
                        {item.title}
                      </span>
                      <MakerBadge maker={item.maker} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-[#986c84]">
                  Inga pågående beställningar.
                </p>
              )}
            </>
          )}
        </Resource>
      </section>
    ),
    stock: (
      <section className={panel}>
        <SectionHeading
          icon={Package}
          title="Lageröversikt"
          to="/inventory"
          linkText="Inventering"
        />

        <Resource resource={data.stock} onRetry={refresh}>
          {(stock) => (
            <div className="grid grid-cols-2 gap-2">
              <div className="min-w-0 rounded-xl bg-[#e2f1e7] p-3 text-[#426f58]">
                <p className="text-xs font-medium">Lagervärde</p>

                <p className="mt-1 break-words text-2xl font-bold">
                  {money(stock.value)}
                </p>

                <p className="mt-1 text-xs">{stock.quantity} st i lager</p>
              </div>

              <div className="min-w-0 rounded-xl bg-[#f4e3ef] p-3 text-[#86546e]">
                <p className="text-xs font-medium">Kvar att tillverka</p>

                <p className="mt-1 text-2xl font-bold">{stock.remaining} st</p>

                <p className="mt-1 text-xs">Utifrån era tillverkningsmål</p>
              </div>
            </div>
          )}
        </Resource>
      </section>
    ),
    checklist: (
      <section className={panel}>
        <SectionHeading
          icon={ListChecks}
          title="Nästa checklista"
          to={nextEvent ? calendarDay(nextDate) : "/calendar"}
          linkText={nextEvent ? "Visa dagen" : "Kalender"}
        />
        <Resource resource={data.checklist} onRetry={refresh}>
          {(checklist) =>
            !checklist ? (
              <p className="text-sm text-[#986c84]">
                Planera ett event för att se checklistan för dagen här.
              </p>
            ) : (
              <>
                <p className="mb-2 text-sm font-semibold text-[#86546e]">
                  {dayTitle(checklist.date)}
                </p>
                <div className="rounded-xl bg-[#e2f1e7] p-3 text-[#426f58]">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span>
                      {checklist.completed} av {checklist.count} klara
                    </span>
                    <CheckCircle2 size={18} />
                  </div>
                  {checklist.count > 0 && (
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full bg-[#7cab90]"
                        style={{
                          width:
                            (100 * checklist.completed) / checklist.count + "%",
                        }}
                      />
                    </div>
                  )}
                </div>
                {checklist.pending.length ? (
                  <ul className="mt-3 divide-y divide-[#f4e8ee]">
                    {checklist.pending.slice(0, 3).map((task) => (
                      <li
                        key={task.task_id}
                        className="flex items-center justify-between gap-2 py-2.5 text-sm"
                      >
                        <span className="min-w-0 break-words">{task.task}</span>
                        {task.assignee && <MakerBadge maker={task.assignee} />}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-[#986c84]">
                    {checklist.count
                      ? "Alla uppgifter klara ♡"
                      : "Inga uppgifter för dagen ännu."}
                  </p>
                )}
                {checklist.pending.length > 3 && (
                  <p className="mt-1 text-xs text-[#986c84]">
                    + {checklist.pending.length - 3} uppgifter till
                  </p>
                )}
              </>
            )
          }
        </Resource>
      </section>
    ),
    actions: (
      <section className={panel}>
        <SectionHeading icon={LayoutDashboard} title="Snabbval" />
        <div className="grid gap-2">
          {actions.map(({ label, to, Icon }) => (
            <Link
              key={label}
              to={to}
              className="flex items-center gap-3 rounded-xl bg-[#FEF2F6] p-3 text-sm font-semibold hover:bg-[#fce5ed]"
            >
              {createElement(Icon, {
                size: 18,
                className: "text-[#a75e81]",
                "aria-hidden": true,
              })}
              {label}
              <Plus size={16} className="ml-auto" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    ),
    history: (
      <section className={panel}>
        <SectionHeading
          icon={Archive}
          title="Senast lagrade konvent"
          to="/sales-archive"
          linkText="Lagring"
        />
        <Resource resource={data.history} onRetry={refresh}>
          {(history) =>
            history.length ? (
              <div className="space-y-2">
                {history.map((item) => (
                  <Link
                    key={item.conId ?? item.id}
                    to={
                      "/sales-details/" +
                      encodeURIComponent(item.conId ?? item.id)
                    }
                    className="flex items-center gap-3 rounded-xl bg-[#FEF2F6] p-3 hover:bg-[#fce5ed]"
                  >
                    <CalendarHeart
                      size={19}
                      className="shrink-0 text-[#a75e81]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-semibold">
                        {item.title}
                      </span>
                      <span className="text-xs text-[#986c84]">
                        {dateKey(item.date)}
                      </span>
                    </span>
                    <ChevronRight
                      size={16}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#986c84]">
                Inga lagrade konvent ännu.
              </p>
            )
          }
        </Resource>
      </section>
    ),

    payments: (
      <section className={panel}>
        <SectionHeading
          icon={CreditCard}
          title="Betalsätt"
          to="/sales-tracker"
          linkText="Försäljning"
        />
        <Resource resource={data.sales} onRetry={refresh}>
          {(sales) => (
            <>
              <p className="mb-2 text-xs text-[#986c84]">
                Ej lagrad försäljning
              </p>
              <div className="space-y-3">
                {sales.payments.map(({ name, amount }) => (
                  <div key={name}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span>{name}</span>
                      <strong className="tabular-nums">{money(amount)}</strong>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#FEF2F6]">
                      <div
                        className="h-full rounded-full bg-[#d58eab]"
                        style={{
                          width:
                            (sales.total > 0
                              ? Math.min(
                                  100,
                                  Math.max(0, (100 * amount) / sales.total),
                                )
                              : 0) + "%",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Resource>
      </section>
    ),
    makers: (
      <section className={panel}>
        <SectionHeading
          icon={UsersRound}
          title="Försäljning per maker"
          to="/sales-tracker"
          linkText="Försäljning"
        />
        <Resource resource={data.sales} onRetry={refresh}>
          {(sales) => (
            <>
              <div className="grid grid-cols-2 gap-2">
                {sales.makers.map(({ maker, amount }) => (
                  <div
                    key={maker}
                    className={
                      "min-w-0 rounded-xl p-3 " +
                      (maker === "T"
                        ? "bg-[#eae1fa] text-[#76569f]"
                        : "bg-[#fcebdc] text-[#89532d]")
                    }
                  >
                    <p className="text-sm font-semibold">Maker {maker}</p>
                    <p className="mt-1 break-words text-xl font-bold tabular-nums">
                      {money(amount)}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-[#986c84]">
                Ej lagrad försäljning · T-M delas mellan T och M.
              </p>
            </>
          )}
        </Resource>
      </section>
    ),
    lowStock: (
      <section className={panel}>
        <SectionHeading
          icon={Package}
          title="Lågt lagersaldo"
          to="/inventory"
          linkText="Inventering"
        />
        <Resource resource={data.stock} onRetry={refresh}>
          {(stock) => (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#fcebdc] p-3 text-[#89532d]">
                  <p className="text-xs font-medium">
                    Få kvar (1–{lowStockLimit})
                  </p>
                  <p className="mt-1 text-2xl font-bold">{stock.low}</p>
                </div>
                <div className="rounded-xl bg-[#fbe6ec] p-3 text-[#963d62]">
                  <p className="text-xs font-medium">Slutsålda</p>
                  <p className="mt-1 text-2xl font-bold">{stock.empty}</p>
                </div>
              </div>
              {stock.attention.length ? (
                <ul className="mt-3 divide-y divide-[#f4e8ee]">
                  {stock.attention.slice(0, 4).map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-sm"
                    >
                      <Link
                        to={
                          item.group_id == null
                            ? "/inventory"
                            : "/inventory?group=" +
                              encodeURIComponent(item.group_id)
                        }
                        className="min-w-0 break-words font-medium hover:underline"
                      >
                        {saleInventoryLabel(item)}
                      </Link>
                      <span
                        className={
                          "shrink-0 font-semibold tabular-nums " +
                          (Number(item.quantity) === 0
                            ? "text-[#963d62]"
                            : "text-[#89532d]")
                        }
                      >
                        {item.quantity} st
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 flex items-center gap-2 text-sm text-[#426f58]">
                  <CheckCircle2 size={16} /> Inget lågt lagersaldo.
                </p>
              )}
              {stock.attention.length > 4 && (
                <p className="mt-1 text-xs text-[#986c84]">
                  + {stock.attention.length - 4} produkter till
                </p>
              )}
            </>
          )}
        </Resource>
      </section>
    ),
  };
  return (
    <DashboardWidgetGrid
      heading={heading}
      actions={headerActions}
      widgets={widgets}
    />
  );
}
