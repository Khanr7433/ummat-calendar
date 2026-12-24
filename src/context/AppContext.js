import React, {
  createContext,
  useState,
  useContext,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { AppState } from "react-native";
import CalendarManifestService from "../services/CalendarManifestService";
import DailyNotificationService from "../services/DailyNotificationService";
import DateService from "../services/DateService";
import WidgetSyncService from "../services/WidgetSyncService";
import NetInfo from "@react-native-community/netinfo";

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  // ... (State definitions remain same) ...
  // Calendar Manifest & Multi-Year State
  const userSelectedYearRef = useRef(false);
  const currentDate = new Date();
  const initialSystemYear = currentDate.getFullYear();
  const initialCalendar = CalendarManifestService.resolveActiveCalendar(
    CalendarManifestService.getBundledManifest(),
    initialSystemYear,
  );
  const initialMonthIndex =
    initialCalendar.selectedYear &&
    initialSystemYear >= Number(initialCalendar.selectedYear)
      ? currentDate.getMonth()
      : 0;

  const [calendarManifest, setCalendarManifest] = useState(
    initialCalendar.manifest,
  );
  const [selectedYear, setSelectedYearState] = useState(
    initialCalendar.selectedYear,
  );
  const [calendarStatus, setCalendarStatus] = useState(initialCalendar.status);
  const [systemYear, setSystemYear] = useState(initialSystemYear);

  const calendarManifestRef = useRef(initialCalendar.manifest);
  calendarManifestRef.current = calendarManifest;

  const availableYears = React.useMemo(
    () =>
      Object.keys(calendarManifest.years).sort((a, b) => Number(a) - Number(b)),
    [calendarManifest],
  );
  const activeCalendarData = selectedYear
    ? calendarManifest.years[selectedYear] || []
    : [];

  const applyManifest = useCallback((manifest) => {
    const now = new Date();
    const targetYear = now.getFullYear();
    const resolved = CalendarManifestService.resolveActiveCalendar(
      manifest,
      targetYear,
    );

    setSystemYear(targetYear);
    setCalendarManifest(resolved.manifest);

    if (!userSelectedYearRef.current) {
      setSelectedYearState(resolved.selectedYear);
      setCalendarStatus(resolved.status);
      if (resolved.status === "current") {
        setCurrentMonthIndex(now.getMonth());
      }
      return;
    }

    setSelectedYearState((prev) => {
      if (prev && resolved.availableYears.includes(prev)) {
        setCalendarStatus(
          prev === String(targetYear)
            ? "current"
            : prev === String(targetYear - 1)
              ? "previous-year"
              : "manual",
        );
        return prev;
      }
      userSelectedYearRef.current = false;
      setCalendarStatus(resolved.status);
      return resolved.selectedYear;
    });
  }, []);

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
        applyManifest(cachedManifest);
      }

      CalendarManifestService.fetchRemoteManifest().then((remoteManifest) => {
        if (remoteManifest) {
          applyManifest(remoteManifest);
        }
      });
    };
    loadData();
  }, [applyManifest]);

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
            applyManifest(remoteManifest);
          }
        });
      }
    });

    return () => unsubscribe();
  }, [applyManifest]);

  // Re-check current year when app returns to foreground (handles New Year rollover)
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        applyManifest(calendarManifestRef.current);
      }
    });

    return () => subscription.remove();
  }, [applyManifest]);

  // Actions
  const toggleFlip = useCallback(() => setShowBack((prev) => !prev), []);

  const setSelectedYear = useCallback(
    (year, { manual = true } = {}) => {
      const yearKey = String(year);
      if (calendarManifest.years[yearKey]) {
        const nowYear = new Date().getFullYear();
        userSelectedYearRef.current = manual;
        setSelectedYearState(yearKey);
        setCalendarStatus(
          yearKey === String(nowYear)
            ? "current"
            : yearKey === String(nowYear - 1)
              ? "previous-year"
              : "manual",
        );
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
      calendarStatus,
      systemYear,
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
      calendarStatus,
      systemYear,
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
