// Svenska datum, veckostart på måndag och kopplingen mellan datum och event.
import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek.js";
import localizedFormat from "dayjs/plugin/localizedFormat.js";
import "dayjs/locale/sv.js";

dayjs.extend(isoWeek);
dayjs.extend(localizedFormat);
dayjs.locale("sv");

export const dateKey = (date) =>
  typeof date === "string"
    ? date.slice(0, 10)
    : dayjs(date).format("YYYY-MM-DD");
export const weekStart = (date) =>
  dayjs(date && dayjs(date).isValid() ? date : undefined).startOf("isoWeek");
export const weekDays = (date) =>
  Array.from({ length: 7 }, (_, index) => weekStart(date).add(index, "day"));
export const calendarLink = (date) =>
  "/calendar?week=" + dateKey(weekStart(date));
export const dayTitle = (date) => {
  const title = dayjs(date).format("dddd D MMMM YYYY");
  return title.charAt(0).toUpperCase() + title.slice(1);
};
export const eventsForDay = (events, date) =>
  events.filter((event) => dateKey(event.date) === dateKey(date));

// Visa kompletta måndag–söndag-rader även när månaden börjar mitt i veckan.
export function monthDays(date) {
  const first = dayjs(date).startOf("month");
  const start = weekStart(first);
  const length =
    Math.ceil((first.diff(start, "day") + first.daysInMonth()) / 7) * 7;
  return Array.from({ length }, (_, i) => start.add(i, "day"));
}

// Jämför lokala kalenderdagar så att sommartid inte påverkar nedräkningen.
export function countdown(date, today) {
  const days = dayjs(dateKey(date)).diff(dayjs(dateKey(today)), "day");
  if (days === 0) return "Idag";
  if (days === 1) return "Imorgon";
  return `Om ${days} dagar`;
}
