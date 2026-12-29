import React from "react";
import { act, create } from "react-test-renderer";

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

jest.mock("../src/services/DailyNotificationService", () => ({
  __esModule: true,
  default: {
    isEnabled: true,
    notificationTime: { hour: 8, minute: 0 },
    useLocation: true,
    loadSettings: jest.fn(),
    saveSettings: jest.fn(),
  },
}));

import CalendarManifestService from "../src/services/CalendarManifestService";
import DailyNotificationService from "../src/services/DailyNotificationService";
import { useCalendarState } from "../src/hooks/useCalendarState";
import { useDailyNotificationSettings } from "../src/hooks/useDailyNotificationSettings";

const currentYear = new Date().getFullYear();

function createManifest(years) {
  return {
    schemaVersion: 1,
    updatedAt: null,
    years: Object.fromEntries(
      years.map((year) => [
        String(year),
        Array.from({ length: 12 }, (_, index) => ({
          id: index,
          monthName: `Month ${index + 1}`,
          frontImage: {
            uri: `https://example.test/${year}/${index + 1}.png`,
          },
        })),
      ]),
    ),
  };
}

function mountHook(renderHook) {
  let result;
  const Probe = () => {
    result = renderHook();
    return null;
  };
  let renderer;

  act(() => {
    renderer = create(React.createElement(Probe));
  });

  return {
    get result() {
      return result;
    },
    unmount() {
      act(() => renderer.unmount());
    },
  };
}

describe("app state hooks", () => {
  let mountedHook;
  const initialNotificationSettings = {
    isEnabled: DailyNotificationService.isEnabled,
    notificationTime: { ...DailyNotificationService.notificationTime },
    useLocation: DailyNotificationService.useLocation,
  };

  afterEach(() => {
    mountedHook?.unmount();
    mountedHook = undefined;
    jest.restoreAllMocks();
    DailyNotificationService.isEnabled =
      initialNotificationSettings.isEnabled;
    DailyNotificationService.notificationTime = {
      ...initialNotificationSettings.notificationTime,
    };
    DailyNotificationService.useLocation =
      initialNotificationSettings.useLocation;
  });

  test("preserves manual year and month selection until that year is unavailable", () => {
    const previousYear = currentYear - 1;
    jest
      .spyOn(CalendarManifestService, "getBundledManifest")
      .mockReturnValue(createManifest([previousYear, currentYear]));

    mountedHook = mountHook(useCalendarState);
    expect(mountedHook.result.selectedYear).toBe(String(currentYear));

    act(() => {
      mountedHook.result.setSelectedYear(previousYear);
      mountedHook.result.setMonthIndex(5);
    });

    expect(mountedHook.result.selectedYear).toBe(String(previousYear));
    expect(mountedHook.result.calendarStatus).toBe("previous-year");
    expect(mountedHook.result.currentMonthIndex).toBe(5);

    act(() => {
      mountedHook.result.applyManifest(createManifest([currentYear]));
    });

    expect(mountedHook.result.selectedYear).toBe(String(currentYear));
    expect(mountedHook.result.calendarStatus).toBe("current");
  });

  test("shows at most previous, current, and next year in selector", () => {
    const previousYear = currentYear - 1;
    const nextYear = currentYear + 1;
    jest
      .spyOn(CalendarManifestService, "getBundledManifest")
      .mockReturnValue(
        createManifest([
          currentYear - 2,
          previousYear,
          currentYear,
          nextYear,
          currentYear + 2,
        ]),
      );

    mountedHook = mountHook(useCalendarState);
    expect(mountedHook.result.availableYears).toEqual([
      String(previousYear),
      String(currentYear),
      String(nextYear),
    ]);

    // When only previousYear exists, keep it visible
    act(() => {
      mountedHook.result.applyManifest(createManifest([previousYear]));
    });
    expect(mountedHook.result.availableYears).toEqual([String(previousYear)]);
  });

  test("loads notification preferences and merges partial updates", async () => {
    DailyNotificationService.isEnabled = false;
    DailyNotificationService.notificationTime = { hour: 9, minute: 15 };
    DailyNotificationService.useLocation = false;
    jest
      .spyOn(DailyNotificationService, "loadSettings")
      .mockResolvedValue(undefined);
    const saveSettings = jest
      .spyOn(DailyNotificationService, "saveSettings")
      .mockResolvedValue(undefined);

    mountedHook = mountHook(useDailyNotificationSettings);

    await act(async () => {
      await mountedHook.result.loadDailyNotificationSettings();
    });

    const loadedDate = new Date(mountedHook.result.dailyNotificationSettings.date);
    expect(mountedHook.result.dailyNotificationSettings.isEnabled).toBe(false);
    expect([loadedDate.getHours(), loadedDate.getMinutes()]).toEqual([9, 15]);

    await act(async () => {
      await mountedHook.result.updateDailyNotificationSettings({
        useLocation: true,
      });
    });

    expect(mountedHook.result.dailyNotificationSettings).toMatchObject({
      isEnabled: false,
      useLocation: true,
    });
    expect(saveSettings).toHaveBeenCalledWith(
      false,
      { hour: 9, minute: 15 },
      true,
    );
  });
});
