// Kontrollerar datumgränser, navigering och nedräkning utan att starta servern.
import test from "node:test";
import assert from "node:assert/strict";
import {
  monthDays,
  countdown,
  dateKey,
  eventsForDay,
  weekDays,
  weekStart,
  calendarLink,
} from "../src/components/calendar/calendarUtils.js";

test("ISO week starts on Monday, including Sunday", () => {
  assert.equal(dateKey(weekStart("2026-12-27")), "2026-12-21");
  assert.deepEqual(weekDays("2026-12-27").map(dateKey), [
    "2026-12-21",
    "2026-12-22",
    "2026-12-23",
    "2026-12-24",
    "2026-12-25",
    "2026-12-26",
    "2026-12-27",
  ]);
});
test("calendar back link preserves a week across a year boundary", () => {
  assert.equal(calendarLink("2027-01-01"), "/calendar?week=2026-12-28");
});
test("event date matching keeps PostgreSQL date values", () => {
  const events = [{ date: "2026-12-27T00:00:00.000Z" }, { date: "2026-12-28" }];
  assert.deepEqual(eventsForDay(events, "2026-12-27"), [events[0]]);
});

test("Månaden täcker hela veckor, skottdagar och årsskiften", () => {
  const leap = monthDays("2024-02-14").map(dateKey);
  assert.equal(leap[0], "2024-01-29");
  assert.ok(leap.includes("2024-02-29"));
  assert.equal(leap.at(-1), "2024-03-03");
  assert.equal(monthDays("2021-02-01").length, 28);
  assert.equal(monthDays("2026-03-01").length, 42);
  assert.equal(dateKey(monthDays("2026-12-22").at(-1)), "2027-01-03");
});

test("Nedräkning följer kalenderdagar även vid byte till sommartid", () => {
  assert.equal(countdown("2026-03-28", "2026-03-28"), "Idag");
  assert.equal(countdown("2026-03-29", "2026-03-28"), "Imorgon");
  assert.equal(countdown("2026-03-30", "2026-03-28"), "Om 2 dagar");
});
