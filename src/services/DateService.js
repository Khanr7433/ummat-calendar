// @ts-check

import AsyncStorage from "@react-native-async-storage/async-storage";
import { APP_CONFIG } from "../constants/Config";

const HIJRI_FETCH_TIMEOUT_MS = 10000;

class DateService {
  constructor() {
    this._inFlightRequests = new Map();
  }

  /**
   * Fetch Hijri calendar data from API based on location/date
   * @param {number} year
   * @param {number} month
   * @param {number | null | undefined} [latitude]
   * @param {number | null | undefined} [longitude]
   */
  async fetchHijriCalendar(year, month, latitude, longitude) {
    const cacheKey = `${year}_${month}`;
    if (this._inFlightRequests.has(cacheKey)) {
      return this._inFlightRequests.get(cacheKey);
    }

    const requestPromise = (async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(
        () => controller.abort(),
        HIJRI_FETCH_TIMEOUT_MS,
      );

      try {
        // Default to Configured Location (India) if location is unavailable
        const lat = latitude || APP_CONFIG.LOCATION.LATITUDE;
        const long = longitude || APP_CONFIG.LOCATION.LONGITUDE;
        const method = APP_CONFIG.LOCATION.METHOD;

        const url = `${APP_CONFIG.HIJRI_API_BASE}/${month}/${year}?method=${method}&latitude=${lat}&longitude=${long}`;

        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) {
          return null;
        }
        const data = await response.json();

        if (data.code === 200 && data.data) {
          // Cache the data
          await this.cacheMonthData(year, month, data.data);
          return data.data;
        }
        return null;
      } catch (error) {
        console.warn("Error fetching Hijri calendar:", error);
        return null;
      } finally {
        clearTimeout(timeoutId);
        this._inFlightRequests.delete(cacheKey);
      }
    })();

    this._inFlightRequests.set(cacheKey, requestPromise);
    return requestPromise;
  }

  /**
   * Cache month data to AsyncStorage and prune stale months
   * @param {number} year
   * @param {number} month
   * @param {any[]} data
   */
  async cacheMonthData(year, month, data) {
    try {
      const key = `${APP_CONFIG.CACHE_KEY_PREFIX}${year}_${month}`;
      await AsyncStorage.setItem(key, JSON.stringify(data));
      await this.pruneOldMonthCaches(new Date(year, month - 1, 1));
    } catch (error) {
      console.warn("Error caching data:", error);
    }
  }

  /**
   * Remove cached Hijri month keys outside [previous, current, next]
   */
  async pruneOldMonthCaches(referenceDate = new Date()) {
    try {
      const allowed = new Set();
      for (const delta of [-1, 0, 1]) {
        const d = new Date(
          referenceDate.getFullYear(),
          referenceDate.getMonth() + delta,
          1,
        );
        allowed.add(
          `${APP_CONFIG.CACHE_KEY_PREFIX}${d.getFullYear()}_${d.getMonth() + 1}`,
        );
      }
      const allKeys = await AsyncStorage.getAllKeys();
      const staleKeys = allKeys.filter(
        (key) =>
          key.startsWith(APP_CONFIG.CACHE_KEY_PREFIX) && !allowed.has(key),
      );
      if (staleKeys.length > 0) {
        await AsyncStorage.multiRemove(staleKeys);
      }
    } catch (error) {
      console.warn("Error pruning Hijri caches:", error);
    }
  }

  /**
   * Get cached data
   * @param {number} year
   * @param {number} month
   */
  async getCachedMonthData(year, month) {
    try {
      const key = `${APP_CONFIG.CACHE_KEY_PREFIX}${year}_${month}`;
      const json = await AsyncStorage.getItem(key);
      return json ? JSON.parse(json) : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Offline fallback for Hijri date using Intl API
   * @param {Date} date
   */
  getOfflineHijriDate(date) {
    try {
      const formatted = new Intl.DateTimeFormat("en-GB-u-ca-islamic", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(date);
      return formatted.replace(" AH", "").trim();
    } catch (e) {
      return "";
    }
  }

  /**
   * Main method to get date data for a specific Date object
   * Returns { gregorian: string, hijri: string }
   * @param {Date} date
   * @param {boolean} [useLocation]
   */
  async getDateData(date, useLocation = true) {
    let hijriDateStr = "";

    // Compute the adjusted lookup date first so month boundaries load the right month
    const adjustedDate = new Date(date);
    adjustedDate.setDate(date.getDate() + APP_CONFIG.HIJRI.ONLINE_DAY_OFFSET);

    const lookupDay = adjustedDate.getDate();
    const lookupMonth = adjustedDate.getMonth() + 1; // 1-12
    const lookupYear = adjustedDate.getFullYear();

    // 1. Try to get from Cache or Online for the adjusted date's month
    let monthData = await this.getCachedMonthData(lookupYear, lookupMonth);

    if (!monthData) {
      // FORCE LOCATION from Config
      const latitude = APP_CONFIG.LOCATION.LATITUDE;
      const longitude = APP_CONFIG.LOCATION.LONGITUDE;

      monthData = await this.fetchHijriCalendar(
        lookupYear,
        lookupMonth,
        latitude,
        longitude,
      );
    }

    // 2. Extract specific adjusted day from month data
    if (monthData) {
      // Aladhan API returns array of days. Format: DD-MM-YYYY
      const dateString = `${String(lookupDay).padStart(2, "0")}-${String(lookupMonth).padStart(2, "0")}-${lookupYear}`;
      const dayData = monthData.find((/** @type {any} */ d) => d.gregorian.date === dateString);

      if (dayData && dayData.hijri) {
        hijriDateStr = `${dayData.hijri.day} ${dayData.hijri.month.en} ${dayData.hijri.year}`;
      }
    }

    // 3. Fallback to Offline Calculation if still empty
    if (!hijriDateStr) {
      // Apply configured offline day offset to match the printed calendar
      const offlineDate = new Date(date);
      offlineDate.setDate(
        date.getDate() + APP_CONFIG.HIJRI.OFFLINE_DAY_OFFSET,
      );
      hijriDateStr = this.getOfflineHijriDate(offlineDate);
    }

    // Gregorian Formatted
    const gregorianDateStr = date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    return {
      gregorian: gregorianDateStr,
      hijri: hijriDateStr,
    };
  }
}

export default new DateService();
