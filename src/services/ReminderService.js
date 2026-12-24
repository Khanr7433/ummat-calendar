import AsyncStorage from "@react-native-async-storage/async-storage";
import NotificationManager from "./NotificationManager";
import { REMINDER_CONFIG, ALERT_TYPES } from "../constants/reminderConfig";

const { STORAGE_KEY } = REMINDER_CONFIG;

import { getAlertOffset } from "../utils/reminderUtils";

async function readRemindersFromStorage() {
  const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
  const data = jsonValue != null ? JSON.parse(jsonValue) : [];

  return data.map((reminder) => ({
    ...reminder,
    alerts: reminder.alerts || [ALERT_TYPES.AT_TIME],
    notificationIds:
      reminder.notificationIds ||
      (reminder.notificationId ? [reminder.notificationId] : []),
  }));
}

async function cancelNotifications(notificationIds) {
  const errors = [];
  for (const notificationId of new Set(notificationIds.filter(Boolean))) {
    try {
      await NotificationManager.cancel(notificationId);
    } catch (error) {
      errors.push(error);
    }
  }

  if (errors.length > 0) {
    const error = new Error(
      `Failed to cancel ${errors.length} reminder notification(s)`,
    );
    error.errors = errors;
    throw error;
  }
}

async function rollbackScheduledNotifications(notificationIds, cause) {
  try {
    await cancelNotifications(notificationIds);
  } catch (cleanupError) {
    console.error(
      "Failed to cancel newly scheduled notifications after reminder failure",
      cleanupError,
    );
    const error = new Error(
      `${cause.message || "Reminder operation failed"}; newly scheduled notifications could not all be cancelled`,
    );
    error.originalError = cause;
    error.cleanupError = cleanupError;
    throw error;
  }

  throw cause;
}

export const ReminderService = {
  async getReminders() {
    try {
      return await readRemindersFromStorage();
    } catch (e) {
      console.error("Error reading reminders", e);
      return [];
    }
  },

  getChannelIdForSound(soundId) {
    const validSound =
      REMINDER_CONFIG.SOUNDS.find((s) => s.id === soundId) ||
      REMINDER_CONFIG.SOUNDS[0];
    return `${REMINDER_CONFIG.CHANNEL_PREFIX}${validSound.id}`;
  },

  async scheduleAlertsForReminder(
    reminder,
    now = new Date(),
    scheduledNotificationIds = [],
  ) {
    const eventDate = new Date(reminder.date);
    const alerts =
      reminder.alerts && reminder.alerts.length > 0
        ? reminder.alerts
        : [ALERT_TYPES.AT_TIME];
    const channelId = this.getChannelIdForSound(reminder.soundId);
    const notificationIds = [];

    for (const alertType of alerts) {
      const offset = getAlertOffset(alertType);
      const triggerDate = new Date(eventDate.getTime() - offset);

      if (triggerDate > now) {
        const notificationId = await NotificationManager.schedule(
          reminder.title,
          reminder.description,
          triggerDate,
          {
            id: reminder.id,
            snoozeMinutes: (reminder.snoozeMinutes || 10).toString(),
            soundId: reminder.soundId,
            originalAlert: alertType,
          },
          channelId,
        );
        notificationIds.push(notificationId);
        scheduledNotificationIds.push(notificationId);
      }
    }

    return { alerts, notificationIds };
  },

  async addReminder(reminder) {
    const scheduledNotificationIds = [];
    try {
      const hasPermission = await NotificationManager.requestPermissions();
      if (!hasPermission) {
        throw new Error("Notification permissions not granted");
      }

      const id = Date.now().toString();
      const { alerts, notificationIds } = await this.scheduleAlertsForReminder(
        { ...reminder, id },
        new Date(),
        scheduledNotificationIds,
      );

      const newReminder = {
        ...reminder,
        id,
        alerts,
        notificationIds,
        // Remove legacy field support in new objects if possible, but keep for now if needed.
        // We will prefer using notificationIds.
        notificationId: null,
      };

      const currentReminders = await readRemindersFromStorage();
      const updatedReminders = [...currentReminders, newReminder];
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedReminders));

      return newReminder;
    } catch (e) {
      console.error("Error adding reminder", e);
      await rollbackScheduledNotifications(scheduledNotificationIds, e);
    }
  },

  async updateReminder(reminder) {
    const scheduledNotificationIds = [];
    let updatedReminder;
    let oldNotificationIds = [];

    try {
      const currentReminders = await readRemindersFromStorage();
      const oldReminderIndex = currentReminders.findIndex(
        (r) => r.id === reminder.id,
      );

      if (oldReminderIndex === -1) {
        throw new Error("Reminder not found");
      }

      const oldReminder = currentReminders[oldReminderIndex];
      oldNotificationIds = [...(oldReminder.notificationIds || [])];
      if (oldReminder.notificationId)
        oldNotificationIds.push(oldReminder.notificationId);

      const { alerts, notificationIds: newNotificationIds } =
        await this.scheduleAlertsForReminder(
          reminder,
          new Date(),
          scheduledNotificationIds,
        );

      updatedReminder = {
        ...reminder,
        alerts,
        notificationIds: newNotificationIds,
        notificationId: null,
      };

      const updatedReminders = [...currentReminders];
      updatedReminders[oldReminderIndex] = updatedReminder;

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedReminders));
    } catch (e) {
      console.error("Error updating reminder", e);
      await rollbackScheduledNotifications(scheduledNotificationIds, e);
    }

    try {
      await cancelNotifications(oldNotificationIds);
    } catch (e) {
      console.error(
        "Reminder was updated, but old notifications could not all be cancelled",
        e,
      );
      const error = new Error(
        "Reminder was updated, but old notifications could not all be cancelled.",
      );
      error.cleanupError = e;
      throw error;
    }

    return updatedReminder;
  },

  async deleteReminder(id) {
    try {
      const currentReminders = await this.getReminders();
      const reminderToDelete = currentReminders.find((r) => r.id === id);

      if (reminderToDelete) {
        const idsToCancel = reminderToDelete.notificationIds || [];
        if (reminderToDelete.notificationId)
          idsToCancel.push(reminderToDelete.notificationId);

        for (const notifId of idsToCancel) {
          await NotificationManager.cancel(notifId);
        }
      }

      const updatedReminders = currentReminders.filter((r) => r.id !== id);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedReminders));
      return true;
    } catch (e) {
      console.error("Error deleting reminder", e);
      return false;
    }
  },

  async snoozeReminder(originalContent, oldNotificationId) {
    try {
      const { title, body, data } = originalContent;
      const snoozeMinutes =
        data && data.snoozeMinutes ? parseInt(data.snoozeMinutes) : 10;
      // Use the soundID from the original data if available, or default
      const soundId = data && data.soundId ? data.soundId : "default";

      // 1. Fetch current reminder to check config
      let reminder = null;
      if (data && data.id) {
        const currentReminders = await this.getReminders();
        reminder = currentReminders.find(
          (r) => r.id === data.id.toString() || r.id === data.id,
        );
      }

      // Check for "Smart Snooze" condition:
      // Single alert && it is "at_time"
      const isSingleAtTimeAlert =
        reminder &&
        reminder.alerts &&
        reminder.alerts.length === 1 &&
        reminder.alerts[0] === ALERT_TYPES.AT_TIME;

      // 2. Logic Branch
      if (isSingleAtTimeAlert) {
        // BRANCH A: Shift the Event Time
        const oldDate = new Date(reminder.date);
        const newDate = new Date(oldDate.getTime() + snoozeMinutes * 60 * 1000);

        const updatedReminder = {
          ...reminder,
          date: newDate.toISOString(),
          // Ensure we keep soundId and other props
        };

        // This will cancel old notifs and schedule new ones at the new time
        await this.updateReminder(updatedReminder);

        return true;
      } else {
        // BRANCH B: Standard Snooze (Temporary Notification)
        // Applies for: Multile alerts, or Pre-event alerts (1 day before etc)
        const triggerDate = new Date(Date.now() + snoozeMinutes * 60 * 1000);
        const channelId = this.getChannelIdForSound(soundId);

        const notificationId = await NotificationManager.schedule(
          `${title} (Snoozed)`,
          body,
          triggerDate,
          { ...data, isSnooze: true },
          channelId,
        );

        // Track this ID in the original reminder without changing event time
        if (reminder) {
          try {
            // Re-fetch to be safe or use current reference
            const currentReminders = await this.getReminders();
            const listIndex = currentReminders.findIndex(
              (r) => r.id === reminder.id,
            );

            if (listIndex !== -1) {
              const targetReminder = currentReminders[listIndex];
              const updatedIds = [...(targetReminder.notificationIds || [])];
              updatedIds.push(notificationId);

              currentReminders[listIndex] = {
                ...targetReminder,
                notificationIds: updatedIds,
              };
              await AsyncStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(currentReminders),
              );
            }
          } catch (storageError) {
            console.error("Error updating storage for snooze ID", storageError);
          }
        }
        return true;
      }
    } catch (e) {
      console.error("Error snoozing reminder", e);
      return false;
    }
  },

  async rescheduleAllReminders() {
    try {
      const currentReminders = await this.getReminders();
      const now = new Date();
      const updatedReminders = [];

      // Collect reminder-owned notification IDs without touching daily date notifications
      const idsToCancel = new Set();
      for (const reminder of currentReminders) {
        if (Array.isArray(reminder.notificationIds)) {
          reminder.notificationIds.forEach((id) => {
            if (id) idsToCancel.add(id);
          });
        }
        if (reminder.notificationId) {
          idsToCancel.add(reminder.notificationId);
        }
      }

      if (typeof NotificationManager.getAllScheduled === "function") {
        const scheduled = await NotificationManager.getAllScheduled();
        for (const req of scheduled || []) {
          const dataType = req?.content?.data?.type;
          if (req?.identifier && dataType !== "daily_date") {
            idsToCancel.add(req.identifier);
          }
        }
      }

      for (const notifId of idsToCancel) {
        await NotificationManager.cancel(notifId);
      }

      // Create an array of promises for scheduling
      const schedulePromises = currentReminders.map(async (reminder) => {
        const { alerts, notificationIds: newNotificationIds } =
          await this.scheduleAlertsForReminder(reminder, now);

        return {
          ...reminder,
          alerts,
          notificationIds: newNotificationIds,
          notificationId: null,
        };
      });

      const processedReminders = await Promise.all(schedulePromises);
      updatedReminders.push(...processedReminders);

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedReminders));
      return true;
    } catch (e) {
      console.error("Error rescheduling reminders", e);
      return false;
    }
  },

  responseSubscription: null,

  initialize() {
    if (this.responseSubscription?.remove) {
      this.responseSubscription.remove();
      this.responseSubscription = null;
    }

    this.responseSubscription = NotificationManager.addResponseListener(
      async (response) => {
        const actionIdentifier = response.actionIdentifier;
        const content = response.notification.request.content;
        const notificationId = response.notification.request.identifier;

        try {
          await NotificationManager.dismiss(notificationId);
        } catch (err) {
          console.warn("Failed to dismiss notification:", err);
        }

        if (actionIdentifier === "SNOOZE") {
          await this.snoozeReminder(content, notificationId);
        }
      },
    );

    // Ensure permissions are requested/channels set up on init
    NotificationManager.requestPermissions();

    return () => {
      if (this.responseSubscription?.remove) {
        this.responseSubscription.remove();
        this.responseSubscription = null;
      }
    };
  },
};
