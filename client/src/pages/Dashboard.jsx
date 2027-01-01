// Startsida: hämtar data och lämnar layouten till DashboardWidgetGrid.
import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { CalendarHeart, ListChecks, Package, RefreshCw } from "lucide-react";
import SalesLayout, { secondary } from "../components/sales/SalesLayout";
import { dateKey, weekStart } from "../components/calendar/calendarUtils";
import useDashboardData from "../components/dashboard/useDashboardData";
import DashboardWidgets from "../components/dashboard/DashboardWidgets";

export default function Dashboard() {
  const [today, setToday] = useState(() => dateKey(dayjs()));
  const [revision, setRevision] = useState(0);
  const data = useDashboardData(today, revision);
  const refresh = () => setRevision((n) => n + 1);
  // Uppdatera kalenderdatum efter midnatt. Hämta ny data när appen öppnas igen.
  useEffect(() => {
    document.title = "Pawsisters – Överblick";
    const updateDate = () => setToday(dateKey(dayjs()));
    const onFocus = () => {
      updateDate();
      setRevision((n) => n + 1);
    };
    const timer = setInterval(updateDate, 60000);
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, []);
  const loading = Object.values(data).some(
    (resource) => resource.status === "loading",
  );
  const nextEvent = data.events.value?.[0];
  const nextDate = nextEvent ? dateKey(nextEvent.date) : today;
  const periodSearch = "?week=" + dateKey(weekStart(nextDate));
  const actions = [
    { label: "Ny lagerprodukt", to: "/add-new-item", Icon: Package },
    {
      label: "Nytt event",
      to: "/calendar/" + today + "/add-event?week=" + dateKey(weekStart(today)),
      Icon: CalendarHeart,
    },
    {
      label: "Ny uppgift",
      to: "/add-task/" + nextDate + periodSearch,
      Icon: ListChecks,
    },
  ];

  return (
    <SalesLayout section="dashboard">
      <DashboardWidgets
        heading={
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#79536b]">
              Överblick ♡
            </h1>
            <p className="mt-2 text-sm text-[#986c84]">
              Era konvent, beställningar och förberedelser på ett ställe.
            </p>
          </div>
        }
        headerActions={
          <button
            type="button"
            className={secondary}
            onClick={refresh}
            disabled={loading}
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
              aria-hidden="true"
            />
            Uppdatera
          </button>
        }
        data={data}
        refresh={refresh}
        today={today}
        nextEvent={nextEvent}
        nextDate={nextDate}
        actions={actions}
      />
    </SalesLayout>
  );
}
