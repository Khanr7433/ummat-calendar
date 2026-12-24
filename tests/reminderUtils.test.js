import {
  formatReminderTime,
  getAlertOffset,
  sortReminders,
} from "../src/utils/reminderUtils";
import { ALERT_TYPES } from "../src/constants/reminderConfig";

describe("reminder utilities", () => {
  test("returns safe offsets for supported and malformed alerts", () => {
    expect(getAlertOffset(ALERT_TYPES.AT_TIME)).toBe(0);
    expect(getAlertOffset(ALERT_TYPES.ONE_DAY_BEFORE)).toBe(86_400_000);
    expect(getAlertOffset(`${ALERT_TYPES.CUSTOM_PREFIX}3`)).toBe(259_200_000);
    expect(getAlertOffset(`${ALERT_TYPES.CUSTOM_PREFIX}invalid`)).toBe(0);
    expect(getAlertOffset(null)).toBe(0);
  });

  test("sorts active reminders before expired ones without mutating input", () => {
    const reminders = [
      { id: "expired", date: "2020-01-01T00:00:00.000Z" },
      { id: "later", date: "2999-01-02T00:00:00.000Z" },
      { id: "sooner", date: "2999-01-01T00:00:00.000Z" },
    ];

    const sorted = sortReminders(reminders);

    expect(sorted.map(({ id }) => id)).toEqual([
      "sooner",
      "later",
      "expired",
    ]);
    expect(reminders.map(({ id }) => id)).toEqual([
      "expired",
      "later",
      "sooner",
    ]);
  });

  test("formats a calendar date with the expected locale order", () => {
    expect(formatReminderTime("2026-04-03T14:05:00.000Z")).toContain(
      "03/04/2026",
    );
  });
});
