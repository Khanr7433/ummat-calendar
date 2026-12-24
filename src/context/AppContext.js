import React, {
  createContext,
  useState,
  useContext,
  useCallback,
  useMemo,
} from "react";
import { useAppStartup } from "../hooks/useAppStartup";
import { useCalendarState } from "../hooks/useCalendarState";
import { useDailyNotificationSettings } from "../hooks/useDailyNotificationSettings";

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const {
    currentMonthIndex,
    setCurrentMonthIndex,
    calendarData,
    calendarStatus,
    systemYear,
    availableYears,
    selectedYear,
    setSelectedYear,
    setMonthIndex,
    applyManifest,
    refreshCurrentCalendar,
  } = useCalendarState();
  const [isScrollEnabled, setIsScrollEnabled] = useState(true);
  const [showBack, setShowBack] = useState(false);

  // Modals Visibility State
  const [isMonthSelectorVisible, setMonthSelectorVisible] = useState(false);
  const [isSettingsVisible, setSettingsVisible] = useState(false);
  const [isRemindersVisible, setRemindersVisible] = useState(false);

  const {
    dailyNotificationSettings,
    loadDailyNotificationSettings,
    updateDailyNotificationSettings,
  } = useDailyNotificationSettings();
  const { headerDate } = useAppStartup({
    loadDailyNotificationSettings,
    applyManifest,
    refreshCurrentCalendar,
  });

  // Actions
  const toggleFlip = useCallback(() => setShowBack((prev) => !prev), []);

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

  const value = useMemo(
    () => ({
      // State
      currentMonthIndex,
      isScrollEnabled,
      showBack,
      isMonthSelectorVisible,
      isSettingsVisible,
      isRemindersVisible,
      calendarData,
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
      calendarData,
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
