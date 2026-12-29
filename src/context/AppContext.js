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

const CalendarContext = createContext();
const UIModalContext = createContext();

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

  const calendarValue = useMemo(
    () => ({
      currentMonthIndex,
      isScrollEnabled,
      showBack,
      calendarData,
      calendarStatus,
      systemYear,
      availableYears,
      selectedYear,
      setSelectedYear,
      setIsScrollEnabled,
      setCurrentMonthIndex,
      setShowBack,
      toggleFlip,
      setMonthIndex,
      headerDate,
    }),
    [
      currentMonthIndex,
      isScrollEnabled,
      showBack,
      calendarData,
      calendarStatus,
      systemYear,
      availableYears,
      selectedYear,
      setSelectedYear,
      toggleFlip,
      setMonthIndex,
      headerDate,
    ],
  );

  const uiModalValue = useMemo(
    () => ({
      isMonthSelectorVisible,
      isSettingsVisible,
      isRemindersVisible,
      openMonthSelector,
      closeMonthSelector,
      openSettings,
      closeSettings,
      openReminders,
      closeReminders,
      dailyNotificationSettings,
      updateDailyNotificationSettings,
    }),
    [
      isMonthSelectorVisible,
      isSettingsVisible,
      isRemindersVisible,
      openMonthSelector,
      closeMonthSelector,
      openSettings,
      closeSettings,
      openReminders,
      closeReminders,
      dailyNotificationSettings,
      updateDailyNotificationSettings,
    ],
  );

  return (
    <UIModalContext.Provider value={uiModalValue}>
      <CalendarContext.Provider value={calendarValue}>
        {children}
      </CalendarContext.Provider>
    </UIModalContext.Provider>
  );
};

export const useCalendar = () => {
  const context = useContext(CalendarContext);
  if (!context) {
    throw new Error("useCalendar must be used within an AppProvider");
  }
  return context;
};

export const useUIModals = () => {
  const context = useContext(UIModalContext);
  if (!context) {
    throw new Error("useUIModals must be used within an AppProvider");
  }
  return context;
};

// Backward-compatible combined hook
export const useApp = () => {
  const calendar = useCalendar();
  const ui = useUIModals();
  return useMemo(() => ({ ...calendar, ...ui }), [calendar, ui]);
};
