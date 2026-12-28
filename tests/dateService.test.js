jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  getAllKeys: jest.fn(),
  multiRemove: jest.fn(),
}));

const AsyncStorage = require("@react-native-async-storage/async-storage");
const DateService = require("../src/services/DateService").default;
const { APP_CONFIG } = require("../src/constants/Config");

describe("DateService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    DateService._inFlightRequests.clear();
  });

  test("coalesces concurrent fetchHijriCalendar calls for same month", async () => {
    const mockData = [{ gregorian: { date: "01-01-2027" }, hijri: { day: "21", month: { en: "Rajab" }, year: "1448" } }];
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ code: 200, data: mockData }),
    });
    AsyncStorage.getAllKeys.mockResolvedValue([]);

    const [a, b, c] = await Promise.all([
      DateService.fetchHijriCalendar(2027, 1, 28.6, 77.2),
      DateService.fetchHijriCalendar(2027, 1, 28.6, 77.2),
      DateService.fetchHijriCalendar(2027, 1, 28.6, 77.2),
    ]);

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(a).toEqual(mockData);
    expect(b).toEqual(mockData);
    expect(c).toEqual(mockData);
  });

  test("returns null when response is not ok", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, json: async () => ({}) });
    const result = await DateService.fetchHijriCalendar(2027, 2, 28.6, 77.2);
    expect(result).toBeNull();
  });

  test("prunes Hijri month cache keys outside [prev, current, next]", async () => {
    const prefix = APP_CONFIG.CACHE_KEY_PREFIX;
    AsyncStorage.getAllKeys.mockResolvedValue([
      `${prefix}2026_10`,
      `${prefix}2026_11`,
      `${prefix}2026_12`,
      `${prefix}2027_1`,
      "unrelated_key",
    ]);

    await DateService.pruneOldMonthCaches(new Date(2026, 11, 15)); // Dec 2026

    expect(AsyncStorage.multiRemove).toHaveBeenCalledWith([`${prefix}2026_10`]);
  });
});
