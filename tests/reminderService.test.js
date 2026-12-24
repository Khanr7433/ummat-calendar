jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

jest.mock("expo-notifications", () => ({
  AndroidImportance: { MAX: 5 },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  AndroidAudioUsage: { ALARM: 1 },
  AndroidAudioContentType: { SONIFICATION: 1 },
}));

jest.mock("../src/services/NotificationManager", () => ({
  __esModule: true,
  default: {
    requestPermissions: jest.fn(),
    schedule: jest.fn(),
    cancel: jest.fn(),
  },
}));

import AsyncStorage from "@react-native-async-storage/async-storage";
import { ALERT_TYPES } from "../src/constants/reminderConfig";
import NotificationManager from "../src/services/NotificationManager";
import { ReminderService } from "../src/services/ReminderService";

const futureDate = () =>
  new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

function createReminder(overrides = {}) {
  return {
    title: "Test reminder",
    description: "Test details",
    date: futureDate(),
    alerts: [ALERT_TYPES.AT_TIME, ALERT_TYPES.ONE_DAY_BEFORE],
    soundId: "default",
    ...overrides,
  };
}

describe("reminder mutation rollback", () => {
  let storedReminders;
  let operationOrder;

  beforeEach(() => {
    jest.clearAllMocks();
    storedReminders = [];
    operationOrder = [];

    AsyncStorage.getItem.mockImplementation(async () =>
      JSON.stringify(storedReminders),
    );
    AsyncStorage.setItem.mockImplementation(async (_key, value) => {
      operationOrder.push("save");
      storedReminders = JSON.parse(value);
    });
    NotificationManager.requestPermissions.mockResolvedValue(true);
    NotificationManager.schedule.mockResolvedValue("new-notification");
    NotificationManager.cancel.mockImplementation(async (id) => {
      operationOrder.push(`cancel:${id}`);
    });
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("cancels partial schedules when a later create notification fails", async () => {
    const schedulingError = new Error("schedule failed");
    NotificationManager.schedule
      .mockResolvedValueOnce("new-1")
      .mockRejectedValueOnce(schedulingError);

    await expect(
      ReminderService.addReminder(createReminder()),
    ).rejects.toBe(schedulingError);

    expect(NotificationManager.cancel).toHaveBeenCalledWith("new-1");
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    expect(storedReminders).toEqual([]);
  });

  test("cancels created notifications when saving a new reminder fails", async () => {
    const storageError = new Error("storage failed");
    AsyncStorage.setItem.mockRejectedValueOnce(storageError);

    await expect(
      ReminderService.addReminder(createReminder()),
    ).rejects.toBe(storageError);

    expect(NotificationManager.cancel).toHaveBeenCalledWith(
      "new-notification",
    );
    expect(storedReminders).toEqual([]);
  });

  test("reports rollback failures after attempting every cancellation", async () => {
    AsyncStorage.setItem.mockRejectedValueOnce(new Error("storage failed"));
    NotificationManager.schedule
      .mockResolvedValueOnce("new-1")
      .mockResolvedValueOnce("new-2");
    NotificationManager.cancel.mockImplementation(async (id) => {
      if (id === "new-1") {
        throw new Error("cancel failed");
      }
    });

    await expect(
      ReminderService.addReminder(createReminder()),
    ).rejects.toMatchObject({
      message: expect.stringContaining(
        "newly scheduled notifications could not all be cancelled",
      ),
    });

    expect(NotificationManager.cancel).toHaveBeenCalledWith("new-1");
    expect(NotificationManager.cancel).toHaveBeenCalledWith("new-2");
  });

  test("keeps the previous update schedule when scheduling fails", async () => {
    const oldReminder = {
      ...createReminder({ alerts: [ALERT_TYPES.AT_TIME] }),
      id: "existing",
      notificationIds: ["old-notification"],
    };
    storedReminders = [oldReminder];
    const schedulingError = new Error("schedule failed");
    NotificationManager.schedule
      .mockResolvedValueOnce("new-1")
      .mockRejectedValueOnce(schedulingError);

    await expect(
      ReminderService.updateReminder({
        ...oldReminder,
        alerts: [ALERT_TYPES.AT_TIME, ALERT_TYPES.ONE_DAY_BEFORE],
      }),
    ).rejects.toBe(schedulingError);

    expect(NotificationManager.cancel).toHaveBeenCalledWith("new-1");
    expect(NotificationManager.cancel).not.toHaveBeenCalledWith(
      "old-notification",
    );
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    expect(storedReminders).toEqual([oldReminder]);
  });

  test("retains the previous schedule when saving an update fails", async () => {
    const oldReminder = {
      ...createReminder({ alerts: [ALERT_TYPES.AT_TIME] }),
      id: "existing",
      notificationIds: ["old-notification"],
    };
    storedReminders = [oldReminder];
    const storageError = new Error("storage failed");
    AsyncStorage.setItem.mockRejectedValueOnce(storageError);

    await expect(
      ReminderService.updateReminder({
        ...oldReminder,
        title: "Updated reminder",
      }),
    ).rejects.toBe(storageError);

    expect(NotificationManager.cancel).toHaveBeenCalledWith(
      "new-notification",
    );
    expect(NotificationManager.cancel).not.toHaveBeenCalledWith(
      "old-notification",
    );
    expect(storedReminders).toEqual([oldReminder]);
  });

  test("persists create and update before cancelling the old schedule", async () => {
    const created = await ReminderService.addReminder(
      createReminder({ alerts: [ALERT_TYPES.AT_TIME] }),
    );

    expect(created.notificationIds).toEqual(["new-notification"]);
    expect(storedReminders).toEqual([created]);

    NotificationManager.schedule.mockResolvedValueOnce("updated-notification");
    const updated = await ReminderService.updateReminder({
      ...created,
      title: "Updated reminder",
    });

    expect(updated.title).toBe("Updated reminder");
    expect(storedReminders).toEqual([updated]);
    expect(operationOrder).toEqual([
      "save",
      "save",
      "cancel:new-notification",
    ]);
  });
});
