jest.mock("react-native-default-preference", () => ({
  __esModule: true,
  default: {
    setName: jest.fn(),
    set: jest.fn(),
  },
}));

jest.mock("../src/services/DateService", () => ({
  __esModule: true,
  default: {
    getDateData: jest.fn(),
    getOfflineHijriDate: jest.fn(() => ""),
  },
}));

import DefaultPreference from "react-native-default-preference";
import DateService from "../src/services/DateService";
import WidgetSyncService from "../src/services/WidgetSyncService";

describe("WidgetSyncService date-aware throttling", () => {
  let warnSpy;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-29T23:59:00"));
    WidgetSyncService.lastSyncTime = 0;
    WidgetSyncService.lastSyncedLocalDate = null;
    DefaultPreference.setName.mockResolvedValue(undefined);
    DefaultPreference.set.mockResolvedValue(undefined);
    DateService.getDateData.mockResolvedValue({ hijri: "9 Rajab 1448" });
    jest.spyOn(console, "log").mockImplementation(() => {});
    warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  test("throttles repeated syncs for the same local date", async () => {
    await WidgetSyncService.sync();
    DefaultPreference.set.mockClear();

    await WidgetSyncService.sync();

    expect(DefaultPreference.set).not.toHaveBeenCalled();
  });

  test("refreshes after local-date rollover even inside the throttle interval", async () => {
    await WidgetSyncService.sync();
    DefaultPreference.set.mockClear();
    jest.setSystemTime(new Date("2026-12-30T00:01:00"));

    await WidgetSyncService.sync();

    expect(DefaultPreference.set).toHaveBeenCalledTimes(2);
  });

  test("does not mark a date synced when a preference write fails", async () => {
    await WidgetSyncService.sync();
    jest.setSystemTime(new Date("2026-12-30T00:01:00"));
    DefaultPreference.set
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("preference write failed"));

    await WidgetSyncService.sync();

    expect(warnSpy).toHaveBeenCalledWith(
      "Failed to sync widget data:",
      expect.any(Error),
    );

    DefaultPreference.set.mockResolvedValue(undefined);
    DefaultPreference.set.mockClear();
    await WidgetSyncService.sync();

    expect(DefaultPreference.set).toHaveBeenCalledTimes(2);
  });
});
