import { salesRequest, jsonRequest } from "../sales/salesApi";

// Both the calendar and the sales views use the same local, demo and production API.
export const getWeekEvents = (start, end) => salesRequest("/calendar/events?" + new URLSearchParams({ start, end }));

export async function getDayEvents(date) {
  try {
    return await salesRequest("/calendar/details?" + new URLSearchParams({ date }));
  } catch (error) {
    // The existing API returns 400 for a date without any events.
    if (error.message === "API-fel (400)") return [];
    throw error;
  }
}

export const getDayTasks = async (date) => {
  const result = await salesRequest("/tasks/" + encodeURIComponent(date));
  return result.task || [];
};
export const createEvent = (event) => salesRequest("/calendar/events", jsonRequest("POST", event));
export const createTask = (task) => salesRequest("/tasks", jsonRequest("POST", task));
export const deleteEvent = (id) => salesRequest("/calendar/" + encodeURIComponent(id), { method: "DELETE" });
export const toggleTask = (id, completed) => salesRequest("/tasks/" + encodeURIComponent(id), jsonRequest("PUT", { completed }));
export const removeTask = (id) => salesRequest("/tasks/" + encodeURIComponent(id), { method: "DELETE" });
export const removeDayTasks = (date) => salesRequest("/tasks/date/" + encodeURIComponent(date), { method: "DELETE" });

export async function getMonthlyNote(year, month) {
  const result = await salesRequest("/calendar/monthly-note?" + new URLSearchParams({ year, month }));
  return (Array.isArray(result) ? result[0]?.note : result?.note) || "";
}
