// Widgetregistret: lägg till nya id:n här och motsvarande kort i DashboardWidgets.jsx.
// De sju tidigare korten syns som standard; de andra kan väljas i redigeringsläget.
export const dashboardWidgets = [
  { id: "events", title: "Kommande event" },
  { id: "sales", title: "Aktiv försäljning" },
  { id: "commissions", title: "Commissions" },
  { id: "stock", title: "Lageröversikt" },
  { id: "checklist", title: "Nästa checklista" },
  { id: "actions", title: "Snabbval" },
  { id: "history", title: "Senast lagrade konvent" },
  { id: "payments", title: "Betalsätt" },
  { id: "makers", title: "Försäljning per maker" },
  { id: "lowStock", title: "Lågt lagersaldo" },
];

export const defaultWidgetOrder = dashboardWidgets
  .slice(0, 7)
  .map(({ id }) => id);
export const dashboardStorageKey = "pawsisters.dashboard.widgets.v1";

const knownIds = new Set(dashboardWidgets.map(({ id }) => id));

// Ignorera okända och dubbla id:n. En tom lista är ett giltigt eget val.
export function normalizeWidgetOrder(value) {
  if (!Array.isArray(value)) return [...defaultWidgetOrder];
  return [...new Set(value.filter((id) => knownIds.has(id)))];
}

export function readWidgetOrder(storage) {
  try {
    const saved = (storage ?? window.localStorage).getItem(dashboardStorageKey);
    return saved === null
      ? [...defaultWidgetOrder]
      : normalizeWidgetOrder(JSON.parse(saved));
  } catch {
    return [...defaultWidgetOrder];
  }
}

export function saveWidgetOrder(order, storage) {
  try {
    (storage ?? window.localStorage).setItem(
      dashboardStorageKey,
      JSON.stringify(normalizeWidgetOrder(order)),
    );
    return true;
  } catch {
    return false;
  }
}

// Flytta ett kort till positionen för ett annat. Övriga kort behåller sin inbördes ordning.
export function moveWidget(order, fromId, toId) {
  const from = order.indexOf(fromId);
  const to = order.indexOf(toId);
  if (from < 0 || to < 0 || from === to) return order;
  const next = [...order];
  next.splice(from, 1);
  next.splice(to, 0, fromId);
  return next;
}
