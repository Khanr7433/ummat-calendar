// @ts-check

import { ALERT_TYPES } from "../constants/reminderConfig";

/**
 * @typedef {{date: string | number}} ReminderWithDate
 */

/**
 * @param {unknown} alertType
 * @returns {number}
 */
export const getAlertOffset = (alertType) => {
  if (typeof alertType !== "string") return 0;
  if (alertType === ALERT_TYPES.AT_TIME) return 0;
  if (alertType === ALERT_TYPES.ONE_DAY_BEFORE) return 24 * 60 * 60 * 1000;
  if (alertType === ALERT_TYPES.TWO_DAYS_BEFORE) return 48 * 60 * 60 * 1000;
  if (alertType === ALERT_TYPES.ONE_WEEK_BEFORE) return 7 * 24 * 60 * 60 * 1000;
  if (alertType.startsWith(ALERT_TYPES.CUSTOM_PREFIX)) {
    const rawDays = alertType.split(":")[1];
    const days = parseInt(rawDays, 10);
    return Number.isFinite(days) && days > 0 ? days * 24 * 60 * 60 * 1000 : 0;
  }
  return 0;
};

/**
 * @param {string} alert
 * @returns {string}
 */
export const getAlertLabel = (alert) => {
  if (alert === ALERT_TYPES.AT_TIME) return "At time";
  if (alert === ALERT_TYPES.ONE_DAY_BEFORE) return "1 day before";
  if (alert === ALERT_TYPES.TWO_DAYS_BEFORE) return "2 days before";
  if (alert === ALERT_TYPES.ONE_WEEK_BEFORE) return "1 week before";
  if (alert.startsWith(ALERT_TYPES.CUSTOM_PREFIX))
    return `${alert.split(":")[1]} days before`;
  return "";
};

/**
 * @template {ReminderWithDate} T
 * @param {T[]} reminders
 * @returns {T[]}
 */
export const sortReminders = (reminders) => {
  const now = new Date();
  return [...reminders].sort((a, b) => {
    const dateA = new Date(a.date);
    const dateB = new Date(b.date);
    const isExpiredA = dateA < now;
    const isExpiredB = dateB < now;

    if (isExpiredA === isExpiredB) {
      return dateA.getTime() - dateB.getTime();
    }
    return isExpiredA ? 1 : -1;
  });
};

/**
 * @param {string | number} date
 * @returns {string}
 */
export const formatReminderTime = (date) => {
  return new Date(date).toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};
