// @ts-check

import { useCallback, useMemo, useRef, useState } from "react";
import CalendarManifestService from "../services/CalendarManifestService";

/** @typedef {import("../types/calendar").CalendarResolutionStatus} CalendarResolutionStatus */
/** @typedef {CalendarResolutionStatus | "manual"} CalendarStateStatus */

/**
 * @typedef {{manual?: boolean}} YearSelectionOptions
 */

export function useCalendarState() {
  const [initialCalendar] = useState(() => {
    const now = new Date();
    const systemYear = now.getFullYear();
    const resolved = CalendarManifestService.resolveActiveCalendar(
      CalendarManifestService.getBundledManifest(),
      systemYear,
    );

    return {
      resolved,
      systemYear,
      currentMonthIndex:
        resolved.selectedYear && systemYear >= Number(resolved.selectedYear)
          ? now.getMonth()
          : 0,
    };
  });

  const userSelectedYearRef = useRef(false);
  const calendarManifestRef = useRef(initialCalendar.resolved.manifest);
  const [calendarManifest, setCalendarManifest] = useState(
    initialCalendar.resolved.manifest,
  );
  const [selectedYear, setSelectedYearState] = useState(
    initialCalendar.resolved.selectedYear,
  );
  const [calendarStatus, setCalendarStatus] = useState(
    /** @type {CalendarStateStatus} */ (initialCalendar.resolved.status),
  );
  const [systemYear, setSystemYear] = useState(initialCalendar.systemYear);
  const [currentMonthIndex, setCurrentMonthIndex] = useState(
    initialCalendar.currentMonthIndex,
  );

  calendarManifestRef.current = calendarManifest;

  const availableYears = useMemo(() => {
    const allYears = Object.keys(calendarManifest.years).sort(
      (a, b) => Number(a) - Number(b),
    );
    const minYear = systemYear - 1;
    const maxYear = systemYear + 1;
    return allYears.filter((y) => {
      const n = Number(y);
      return n >= minYear && n <= maxYear;
    });
  }, [calendarManifest, systemYear]);
  const activeCalendarData = selectedYear
    ? calendarManifest.years[selectedYear] || []
    : [];

  const applyManifest = useCallback(
    /**
     * @param {unknown} manifest
     */
    (manifest) => {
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

      setSelectedYearState((previousYear) => {
        if (previousYear && resolved.availableYears.includes(previousYear)) {
          setCalendarStatus(
            previousYear === String(targetYear)
              ? "current"
              : previousYear === String(targetYear - 1)
                ? "previous-year"
                : "manual",
          );
          return previousYear;
        }
        userSelectedYearRef.current = false;
        setCalendarStatus(resolved.status);
        return resolved.selectedYear;
      });
    },
    [],
  );

  const refreshCurrentCalendar = useCallback(() => {
    applyManifest(calendarManifestRef.current);
  }, [applyManifest]);

  const setSelectedYear = useCallback(
    /**
     * @param {string | number} year
     * @param {YearSelectionOptions} [options]
     */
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
    /**
     * @param {number} index
     */
    (index) => {
      if (index >= 0 && index < activeCalendarData.length) {
        setCurrentMonthIndex(index);
      }
    },
    [activeCalendarData.length],
  );

  return {
    currentMonthIndex,
    setCurrentMonthIndex,
    calendarData: activeCalendarData,
    calendarStatus,
    systemYear,
    availableYears,
    selectedYear,
    setSelectedYear,
    setMonthIndex,
    applyManifest,
    refreshCurrentCalendar,
  };
}
