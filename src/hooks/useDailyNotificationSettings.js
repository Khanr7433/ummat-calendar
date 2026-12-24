import { useCallback, useState } from "react";
import DailyNotificationService from "../services/DailyNotificationService";

export function useDailyNotificationSettings() {
  const [dailyNotificationSettings, setDailyNotificationSettings] = useState({
    isEnabled: true,
    date: new Date().setHours(8, 0, 0, 0),
    useLocation: false,
  });

  const loadDailyNotificationSettings = useCallback(async () => {
    await DailyNotificationService.loadSettings();
    setDailyNotificationSettings({
      isEnabled: DailyNotificationService.isEnabled,
      date: new Date().setHours(
        DailyNotificationService.notificationTime.hour,
        DailyNotificationService.notificationTime.minute,
      ),
      useLocation: DailyNotificationService.useLocation,
    });
  }, []);

  const updateDailyNotificationSettings = useCallback(
    async (settings) => {
      const newSettings = { ...dailyNotificationSettings, ...settings };
      setDailyNotificationSettings(newSettings);

      const date = new Date(newSettings.date);
      await DailyNotificationService.saveSettings(
        newSettings.isEnabled,
        { hour: date.getHours(), minute: date.getMinutes() },
        newSettings.useLocation,
      );
    },
    [dailyNotificationSettings],
  );

  return {
    dailyNotificationSettings,
    loadDailyNotificationSettings,
    updateDailyNotificationSettings,
  };
}
