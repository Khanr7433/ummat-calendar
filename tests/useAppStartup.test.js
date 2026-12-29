import React from "react";
import { AppState } from "react-native";
import { act, create } from "react-test-renderer";

jest.mock("@react-native-community/netinfo", () => ({
  __esModule: true,
  default: { addEventListener: jest.fn(() => jest.fn()) },
}));

jest.mock("../src/services/CalendarManifestService", () => ({
  __esModule: true,
  default: {
    fetchRemoteManifest: jest.fn(),
    loadCachedManifest: jest.fn(),
  },
}));

jest.mock("../src/services/DateService", () => ({
  __esModule: true,
  default: {
    getDateData: jest.fn(),
    getOfflineHijriDate: jest.fn(() => ""),
  },
}));

jest.mock("../src/services/PdfPrefetchService", () => ({
  pruneStalePdfs: jest.fn(),
}));

jest.mock("../src/services/WidgetSyncService", () => ({
  __esModule: true,
  default: { sync: jest.fn() },
}));

import CalendarManifestService from "../src/services/CalendarManifestService";
import DateService from "../src/services/DateService";
import WidgetSyncService from "../src/services/WidgetSyncService";
import { useAppStartup } from "../src/hooks/useAppStartup";

function mountStartupHook(dependencies) {
  let result;
  let renderer;
  const Probe = () => {
    result = useAppStartup(dependencies);
    return null;
  };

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

describe("useAppStartup widget synchronization", () => {
  let mountedHook;
  let activeStateListener;

  beforeEach(() => {
    jest
      .spyOn(AppState, "addEventListener")
      .mockImplementation((_event, listener) => {
        activeStateListener = listener;
        return { remove: jest.fn() };
      });
    DateService.getDateData.mockReturnValue(new Promise(() => {}));
    CalendarManifestService.loadCachedManifest.mockReturnValue(
      new Promise(() => {}),
    );
  });

  afterEach(() => {
    mountedHook?.unmount();
    mountedHook = undefined;
    activeStateListener = undefined;
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  test("starts widget sync before unrelated startup loading finishes", () => {
    mountedHook = mountStartupHook({
      loadDailyNotificationSettings: () => new Promise(() => {}),
      applyManifest: jest.fn(),
      refreshCurrentCalendar: jest.fn(),
    });

    expect(WidgetSyncService.sync).toHaveBeenCalledTimes(1);
  });

  test("requests widget sync when the app becomes active", () => {
    const refreshCurrentCalendar = jest.fn();
    mountedHook = mountStartupHook({
      loadDailyNotificationSettings: () => new Promise(() => {}),
      applyManifest: jest.fn(),
      refreshCurrentCalendar,
    });

    act(() => activeStateListener("active"));

    expect(refreshCurrentCalendar).toHaveBeenCalledTimes(1);
    expect(WidgetSyncService.sync).toHaveBeenCalledTimes(2);
  });
});
