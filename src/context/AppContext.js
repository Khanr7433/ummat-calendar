import React, {
  createContext,
  useState,
  useContext,
  useCallback,
  useEffect,
} from "react";
import calendarData from "../data/calendarData";
import CalendarManifestService from "../services/CalendarManifestService";
import DailyNotificationService from "../services/DailyNotificationService";
import DateService from "../services/DateService";
import WidgetSyncService from "../services/WidgetSyncService";
import NetInfo from "@react-native-community/netinfo";

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  // ... (State definitions remain same) ...
  // Calendar Manifest & Multi-Year State
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const initialCalendar = CalendarManifestService.resolveActiveCalendar(
    CalendarManifestService.getBundledManifest(),
    currentYear,
  );
  const initialMonthIndex =
    currentYear >= Number(initialCalendar.selectedYear)
      ? currentDate.getMonth()
      : 0;

  const [calendarManifest, setCalendarManifest] = useState(
    initialCalendar.manifest,
  );
  const [selectedYear, setSelectedYearState] = useState(
    initialCalendar.selectedYear,
  );
  const availableYears = React.useMemo(
    () =>
      Object.keys(calendarManifest.years).sort((a, b) => Number(a) - Number(b)),
    [calendarManifest],
  );
  const activeCalendarData =
    calendarManifest.years[selectedYear] || calendarData;

  const [currentMonthIndex, setCurrentMonthIndex] = useState(initialMonthIndex);
  const [isScrollEnabled, setIsScrollEnabled] = useState(true);
  const [showBack, setShowBack] = useState(false);

  // Modals Visibility State
  const [isMonthSelectorVisible, setMonthSelectorVisible] = useState(false);
  const [isSettingsVisible, setSettingsVisible] = useState(false);
  const [isRemindersVisible, setRemindersVisible] = useState(false);

  // Daily Notification State
  const [dailyNotificationSettings, setDailyNotificationSettings] = useState({
    isEnabled: true, // Always enabled
    date: new Date().setHours(8, 0, 0, 0), // Default 8 AM
    useLocation: false,
  });

  // Header Date State
  const [headerDate, setHeaderDate] = useState(() => {
    const today = new Date();
    return {
      hijri: DateService.getOfflineHijriDate(today),
      gregorian: today.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        weekday: "long",
      }),
    };
  });

  // Load settings and date on mount
  useEffect(() => {
    const loadData = async () => {
      // 1. Load Settings
      await DailyNotificationService.loadSettings();
      setDailyNotificationSettings({
        isEnabled: DailyNotificationService.isEnabled,
        date: new Date().setHours(
          DailyNotificationService.notificationTime.hour,
          DailyNotificationService.notificationTime.minute,
        ),
        useLocation: DailyNotificationService.useLocation,
      });

      // 2. Load Header Date
      // Always try to use location for correctness as per requirements
      const dateData = await DateService.getDateData(new Date(), true);
      setHeaderDate(dateData);

      // 3. Sync Widget
      await WidgetSyncService.sync();

      // 4. Load cached calendar manifest immediately, then refresh remotely in background
      const cachedManifest = await CalendarManifestService.loadCachedManifest();
      if (cachedManifest) {
        const resolved = CalendarManifestService.resolveActiveCalendar(
          cachedManifest,
          new Date().getFullYear(),
        );
        setCalendarManifest(resolved.manifest);
        setSelectedYearState(resolved.selectedYear);
      }

      CalendarManifestService.fetchRemoteManifest().then((remoteManifest) => {
        if (remoteManifest) {
          const resolved = CalendarManifestService.resolveActiveCalendar(
            remoteManifest,
            new Date().getFullYear(),
          );
          setCalendarManifest(resolved.manifest);
          setSelectedYearState((prev) =>
            resolved.availableYears.includes(prev)
              ? prev
              : resolved.selectedYear,
          );
        }
      });
    };
    loadData();
  }, []);

  // Listen for Network State Changes
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable) {
        // Re-fetch date data when online
        DateService.getDateData(new Date(), true).then((dateData) => {
          if (dateData) {
            setHeaderDate(dateData);
            // Sync Widget on update
            WidgetSyncService.sync();
          }
        });

        // Refresh calendar manifest when back online
        CalendarManifestService.fetchRemoteManifest().then((remoteManifest) => {
          if (remoteManifest) {
            const resolved = CalendarManifestService.resolveActiveCalendar(
              remoteManifest,
              new Date().getFullYear(),
            );
            setCalendarManifest(resolved.manifest);
            setSelectedYearState((prev) =>
              resolved.availableYears.includes(prev)
                ? prev
                : resolved.selectedYear,
            );
          }
        });
      }
    });

    return () => unsubscribe();
  }, []);

  // Actions
  const toggleFlip = useCallback(() => setShowBack((prev) => !prev), []);

  const setSelectedYear = useCallback(
    (year) => {
      const yearKey = String(year);
      if (calendarManifest.years[yearKey]) {
        setSelectedYearState(yearKey);
      }
    },
    [calendarManifest],
  );

  const setMonthIndex = useCallback(
    (index) => {
      if (index >= 0 && index < activeCalendarData.length) {
        setCurrentMonthIndex(index);
      }
    },
    [activeCalendarData.length],
  );

  const openMonthSelector = useCallback(
    () => setMonthSelectorVisible(true),
    [],
  );
  const closeMonthSelector = useCallback(
    () => setMonthSelectorVisible(false),
    [],
  );

  const openSettings = useCallback(() => setSettingsVisible(true), []);
  const closeSettings = useCallback(() => setSettingsVisible(false), []);

  const openReminders = useCallback(() => setRemindersVisible(true), []);
  const closeReminders = useCallback(() => setRemindersVisible(false), []);

  const updateDailyNotificationSettings = async (settings) => {
    const newSettings = { ...dailyNotificationSettings, ...settings };
    setDailyNotificationSettings(newSettings);

    const date = new Date(newSettings.date);
    await DailyNotificationService.saveSettings(
      newSettings.isEnabled,
      { hour: date.getHours(), minute: date.getMinutes() },
      newSettings.useLocation,
    );
  };

  const value = React.useMemo(
    () => ({
      // State
      currentMonthIndex,
      isScrollEnabled,
      showBack,
      isMonthSelectorVisible,
      isSettingsVisible,
      isRemindersVisible,
      calendarData: activeCalendarData,
      availableYears,
      selectedYear,
      setSelectedYear,

      // Setters
      setIsScrollEnabled,
      setCurrentMonthIndex,

      // Actions
      toggleFlip,
      setMonthIndex,
      openMonthSelector,
      closeMonthSelector,
      openSettings,
      closeSettings,
      openReminders,
      closeReminders,
      dailyNotificationSettings,
      updateDailyNotificationSettings,
      headerDate,
    }),
    [
      currentMonthIndex,
      isScrollEnabled,
      showBack,
      isMonthSelectorVisible,
      isSettingsVisible,
      isRemindersVisible,
      dailyNotificationSettings,
      headerDate,
      activeCalendarData,
      availableYears,
      selectedYear,
      setSelectedYear,
      toggleFlip,
      setMonthIndex,
      openMonthSelector,
      closeMonthSelector,
      openSettings,
      closeSettings,
      openReminders,
      closeReminders,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};
