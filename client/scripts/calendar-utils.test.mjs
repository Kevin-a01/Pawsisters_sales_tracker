import test from "node:test";
import assert from "node:assert/strict";
import { dateKey, eventsForDay, weekDays, weekStart, calendarLink } from "../src/components/calendar/calendarUtils.js";

test("ISO week starts on Monday, including Sunday", () => {
  assert.equal(dateKey(weekStart("2026-12-27")), "2026-12-21");
  assert.deepEqual(weekDays("2026-12-27").map(dateKey), ["2026-12-21","2026-12-22","2026-12-23","2026-12-24","2026-12-25","2026-12-26","2026-12-27"]);
});
test("calendar back link preserves a week across a year boundary", () => {
  assert.equal(calendarLink("2027-01-01"), "/?week=2026-12-28");
});
test("event date matching keeps PostgreSQL date values", () => {
  const events=[{date:"2026-12-27T00:00:00.000Z"},{date:"2026-12-28"}];
  assert.deepEqual(eventsForDay(events,"2026-12-27"),[events[0]]);
});
