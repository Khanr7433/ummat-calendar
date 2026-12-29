// @ts-check

import AsyncStorage from "@react-native-async-storage/async-storage";
import { APP_CONFIG } from "../constants/Config";
import bundledManifest from "../../calendar-manifest.json";

/** @typedef {import("../types/calendar").CalendarManifest} CalendarManifest */
/** @typedef {import("../types/calendar").CalendarMedia} CalendarMedia */
/** @typedef {import("../types/calendar").CalendarResolution} CalendarResolution */

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
const isRecord = (value) => value !== null && typeof value === "object";

/**
 * @param {unknown} value
 * @returns {value is string}
 */
const isHttpsUrl = (value) =>
  typeof value === "string" && value.startsWith("https://");

/**
 * @param {unknown} media
 * @returns {media is CalendarMedia}
 */
const isValidMedia = (media) =>
  isRecord(media) && media.uri != null && isHttpsUrl(media.uri);

/**
 * @param {unknown} media
 * @returns {boolean}
 */
const isValidOptionalMedia = (media) => {
  if (media == null || typeof media !== "object" || !("uri" in media)) {
    return true;
  }
  return media.uri == null || isHttpsUrl(media.uri);
};

/**
 * @param {unknown} entry
 * @returns {entry is import("../types/calendar").CalendarMonthEntry}
 */
const isValidMonthEntry = (entry) => {
  if (!isRecord(entry)) return false;
  if (typeof entry.id !== "number" || !Number.isFinite(entry.id)) return false;
  if (typeof entry.monthName !== "string" || entry.monthName.trim().length === 0)
    return false;

  const hasFront = isValidMedia(entry.frontImage) || isValidMedia(entry.frontPdf);
  if (!hasFront) return false;

  if (!isValidOptionalMedia(entry.frontImage)) return false;
  if (!isValidOptionalMedia(entry.backImage)) return false;
  if (!isValidOptionalMedia(entry.frontPdf)) return false;
  if (!isValidOptionalMedia(entry.backPdf)) return false;
  return true;
};

/**
 * @param {unknown} payload
 * @returns {payload is CalendarManifest}
 */
export const validateManifest = (payload) => {
  if (!isRecord(payload)) return false;
  if (payload.schemaVersion !== 1) return false;
  if (!isRecord(payload.years)) return false;

  const yearKeys = Object.keys(payload.years);
  if (yearKeys.length === 0) return false;

  for (const yearKey of yearKeys) {
    if (!/^\d{4}$/.test(yearKey)) return false;
    const months = payload.years[yearKey];
    if (!Array.isArray(months) || months.length !== 12) return false;
    if (!months.every(isValidMonthEntry)) return false;
  }

  return true;
};

/** @returns {CalendarManifest} */
export const getBundledManifest = () =>
  /** @type {CalendarManifest} */ (bundledManifest);

/**
 * @param {unknown} manifest
 * @param {number} [targetYear]
 * @returns {CalendarResolution}
 */
export const resolveActiveCalendar = (
  manifest,
  targetYear = new Date().getFullYear(),
) => {
  const safeManifest = validateManifest(manifest)
    ? manifest
    : getBundledManifest();

  const availableYears = Object.keys(safeManifest.years).sort(
    (a, b) => Number(a) - Number(b),
  );
  const currentYearKey = String(targetYear);
  const previousYearKey = String(targetYear - 1);

  if (availableYears.includes(currentYearKey)) {
    return {
      manifest: safeManifest,
      availableYears,
      selectedYear: currentYearKey,
      status: "current",
      months: safeManifest.years[currentYearKey],
    };
  }

  if (availableYears.includes(previousYearKey)) {
    return {
      manifest: safeManifest,
      availableYears,
      selectedYear: previousYearKey,
      status: "previous-year",
      months: safeManifest.years[previousYearKey],
    };
  }

  return {
    manifest: safeManifest,
    availableYears,
    selectedYear: null,
    status: "unavailable",
    months: [],
  };
};

class CalendarManifestService {
  constructor() {
    /** @type {Promise<CalendarManifest | null> | null} */
    this._inFlightFetch = null;
  }

  async loadCachedManifest() {
    try {
      const raw = await AsyncStorage.getItem(
        APP_CONFIG.CALENDAR_MANIFEST_CACHE_KEY,
      );
      if (!raw) return null;
      const parsed = /** @type {unknown} */ (JSON.parse(raw));
      if (!validateManifest(parsed)) return null;

      // Ignore a stale cache if the bundled manifest is newer
      const bundled = getBundledManifest();
      const cachedTime = parsed.updatedAt
        ? Date.parse(String(parsed.updatedAt))
        : 0;
      const bundledTime = bundled.updatedAt
        ? Date.parse(String(bundled.updatedAt))
        : 0;
      if (bundledTime > cachedTime) {
        return null;
      }

      return parsed;
    } catch (error) {
      console.warn("Error reading cached calendar manifest:", error);
      return null;
    }
  }

  /** @param {unknown} manifest */
  async saveCachedManifest(manifest) {
    try {
      if (!validateManifest(manifest)) return false;
      await AsyncStorage.setItem(
        APP_CONFIG.CALENDAR_MANIFEST_CACHE_KEY,
        JSON.stringify(manifest),
      );
      return true;
    } catch (error) {
      console.warn("Error caching calendar manifest:", error);
      return false;
    }
  }

  async fetchRemoteManifest() {
    if (this._inFlightFetch) {
      return this._inFlightFetch;
    }

    const url = APP_CONFIG.CALENDAR_MANIFEST_URL;
    if (!url || !isHttpsUrl(url)) {
      return null;
    }

    this._inFlightFetch = (async () => {
      const controller = new AbortController();
      const timeoutMs = APP_CONFIG.CALENDAR_MANIFEST_TIMEOUT_MS || 15000;
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) return null;

        const payload = /** @type {unknown} */ (await response.json());
        if (!validateManifest(payload)) {
          console.warn("Ignoring invalid remote calendar manifest payload");
          return null;
        }

        await this.saveCachedManifest(payload);
        return payload;
      } catch (error) {
        console.warn("Error fetching remote calendar manifest:", error);
        return null;
      } finally {
        clearTimeout(timeoutId);
        this._inFlightFetch = null;
      }
    })();

    return this._inFlightFetch;
  }

  /**
   * @param {unknown} payload
   * @returns {payload is CalendarManifest}
   */
  validateManifest(payload) {
    return validateManifest(payload);
  }

  /** @returns {CalendarManifest} */
  getBundledManifest() {
    return getBundledManifest();
  }

  /**
   * @param {unknown} manifest
   * @param {number} [targetYear]
   * @returns {CalendarResolution}
   */
  resolveActiveCalendar(manifest, targetYear = new Date().getFullYear()) {
    return resolveActiveCalendar(manifest, targetYear);
  }
}

export default new CalendarManifestService();
