// Alla kort hämtar befintliga GET-endpoints. Ett fel ska inte dölja övriga delar.
import { useEffect, useState } from "react";
import { getDayTasks, getUpcoming } from "../calendar/calendarApi";
import { getCommissions } from "../commissions/commissionApi";
import { getInventory, getInventoryGroups } from "../inventory/inventoryApi";
import { salesRequest } from "../sales/salesApi";
import {
  activeOverview,
  checklistOverview,
  commissionOverview,
  stockOverview,
  salesBreakdown,
  upcomingOverview,
} from "./dashboardUtils";

const keys = [
  "sales",
  "events",
  "stock",
  "commissions",
  "checklist",
  "history",
];
const initial = () =>
  Object.fromEntries(keys.map((key) => [key, { status: "loading" }]));

export default function useDashboardData(today, refresh) {
  const [data, setData] = useState(initial);
  useEffect(() => {
    let cancelled = false;
    setData(initial());
    function update(key, value) {
      if (!cancelled) setData((previous) => ({ ...previous, [key]: value }));
    }
    async function load(key, fetchData) {
      try {
        const value = await fetchData();
        update(key, { status: "ready", value });
        return value;
      } catch {
        update(key, { status: "error" });
        return null;
      }
    }

    load("sales", async () => {
      const [conventions, sales] = await Promise.all([
        salesRequest("/cons/active"),
        salesRequest("/products"),
      ]);
      return {
        ...activeOverview(conventions, sales),
        ...salesBreakdown(sales),
      };
    });
    load("stock", async () => {
      const [products, groups] = await Promise.all([
        getInventory(),
        getInventoryGroups(),
      ]);
      return stockOverview(products, groups);
    });
    load("commissions", async () => commissionOverview(await getCommissions()));
    load("history", () => salesRequest("/stored_products/recent"));
    // Uppgifter är kopplade till kalenderdagen, inte till ett specifikt event.
    // Hämta endast checklistan för närmaste event, inte uppgifter för hela året.
    load("events", async () =>
      upcomingOverview(await getUpcoming(today), today),
    ).then((events) => {
      if (cancelled) return;
      if (!events) {
        update("checklist", { status: "error" });
      } else if (!events.length) {
        update("checklist", { status: "ready", value: null });
      } else {
        const date = String(events[0].date).slice(0, 10);
        load("checklist", async () => ({
          date,
          ...checklistOverview(await getDayTasks(date)),
        }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [today, refresh]);
  return data;
}
