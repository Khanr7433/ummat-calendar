import React from "react";
import { act, create } from "react-test-renderer";

jest.mock("react-native-safe-area-context", () => ({
  SafeAreaProvider: ({ children }) => children,
}));

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

jest.mock("expo-constants", () => ({
  __esModule: true,
  default: { expoConfig: { version: "1.0.0" } },
}));

jest.mock("./../src/screens/CustomSplashScreen", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("./../src/screens/HomeScreen", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("./../src/components/ErrorBoundary", () => ({
  __esModule: true,
  default: ({ children }) => children,
}));

jest.mock("./../src/context/AppContext", () => ({
  AppProvider: ({ children }) => children,
}));

jest.mock("./../src/services/ReminderService", () => ({
  ReminderService: {
    initialize: jest.fn(),
    rescheduleAllReminders: jest.fn(),
  },
}));

jest.mock("./../src/services/BackgroundSync", () => ({
  registerBackgroundSync: jest.fn(),
}));

jest.mock("./../src/services/DailyNotificationService", () => ({
  __esModule: true,
  default: { refresh: jest.fn() },
}));

jest.mock("./../src/services/InAppUpdate", () => ({
  checkAppUpdate: jest.fn(),
}));

import AsyncStorage from "@react-native-async-storage/async-storage";
import App from "../App";
import { ReminderService } from "../src/services/ReminderService";
import { registerBackgroundSync } from "../src/services/BackgroundSync";
import DailyNotificationService from "../src/services/DailyNotificationService";
import { checkAppUpdate } from "../src/services/InAppUpdate";

const flushStartup = () => new Promise((resolve) => setTimeout(resolve, 0));

function createDeferred() {
  let resolve;
  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

describe("App startup orchestration", () => {
  let renderer;

  beforeEach(() => {
    AsyncStorage.getItem.mockResolvedValue(null);
    AsyncStorage.setItem.mockResolvedValue(undefined);
    ReminderService.initialize.mockReturnValue(undefined);
    ReminderService.rescheduleAllReminders.mockResolvedValue(true);
    registerBackgroundSync.mockResolvedValue(undefined);
    DailyNotificationService.refresh.mockResolvedValue(undefined);
    checkAppUpdate.mockReturnValue(undefined);
  });

  afterEach(() => {
    act(() => renderer?.unmount());
    renderer = undefined;
    jest.clearAllMocks();
  });

  test("reschedules reminders before refreshing daily notifications", async () => {
    const events = [];
    ReminderService.rescheduleAllReminders.mockImplementation(async () => {
      events.push("reminders");
      return true;
    });
    DailyNotificationService.refresh.mockImplementation(async () => {
      events.push("daily");
    });

    await act(async () => {
      renderer = create(React.createElement(App));
      await flushStartup();
    });

    expect(events).toEqual(["reminders", "daily"]);
    expect(registerBackgroundSync).toHaveBeenCalledTimes(1);
    expect(checkAppUpdate).toHaveBeenCalledTimes(1);
  });

  test("registers background sync independently and delays update checks until notifications finish", async () => {
    const reminderReschedule = createDeferred();
    const dailyRefresh = createDeferred();
    ReminderService.rescheduleAllReminders.mockReturnValue(
      reminderReschedule.promise,
    );
    DailyNotificationService.refresh.mockReturnValue(dailyRefresh.promise);

    await act(async () => {
      renderer = create(React.createElement(App));
      await flushStartup();
    });

    expect(ReminderService.rescheduleAllReminders).toHaveBeenCalledTimes(1);
    expect(registerBackgroundSync).toHaveBeenCalledTimes(1);
    expect(DailyNotificationService.refresh).not.toHaveBeenCalled();
    expect(checkAppUpdate).not.toHaveBeenCalled();

    await act(async () => {
      reminderReschedule.resolve(true);
      await flushStartup();
    });

    expect(DailyNotificationService.refresh).toHaveBeenCalledTimes(1);
    expect(checkAppUpdate).not.toHaveBeenCalled();

    await act(async () => {
      dailyRefresh.resolve(undefined);
      await flushStartup();
    });

    expect(checkAppUpdate).toHaveBeenCalledTimes(1);
  });
});
