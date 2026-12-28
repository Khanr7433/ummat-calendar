jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

jest.mock("../src/services/NotificationManager", () => ({
  __esModule: true,
  default: {
    requestPermissions: jest.fn(),
    schedule: jest.fn(),
    cancel: jest.fn(),
  },
}));

const AsyncStorage = require("@react-native-async-storage/async-storage");
const DailyNotificationService = require("../src/services/DailyNotificationService").default;

describe("DailyNotificationService.loadSettings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    DailyNotificationService.isEnabled = true;
    DailyNotificationService.useLocation = true;
    DailyNotificationService.notificationTime = { hour: 8, minute: 0 };
  });

  test("restores persisted disabled state and custom time", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(
      JSON.stringify({
        isEnabled: false,
        useLocation: false,
        notificationTime: { hour: 6, minute: 30 },
      }),
    );

    await DailyNotificationService.loadSettings();

    expect(DailyNotificationService.isEnabled).toBe(false);
    expect(DailyNotificationService.useLocation).toBe(false);
    expect(DailyNotificationService.notificationTime).toEqual({
      hour: 6,
      minute: 30,
    });
  });

  test("keeps safe defaults when stored notificationTime is invalid", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(
      JSON.stringify({
        isEnabled: true,
        notificationTime: { hour: 99, minute: -5 },
      }),
    );

    await DailyNotificationService.loadSettings();

    expect(DailyNotificationService.notificationTime).toEqual({
      hour: 8,
      minute: 0,
    });
  });
});
