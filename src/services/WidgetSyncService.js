// @ts-check

import DefaultPreference from "react-native-default-preference";
import { NativeModules } from "react-native";
import DateService from "./DateService";
import {
  urduMonths,
  urduDays,
  formatHijriDateUrdu,
} from "../utils/UrduDateUtils";
import { APP_CONFIG } from "../constants/Config";

// ... (mappings remain same) ...

class WidgetSyncService {
  constructor() {
    this.lastSyncTime = 0;
    /** @type {string | null} */
    this.lastSyncedLocalDate = null;
    this.MIN_SYNC_INTERVAL = 10000; // 10 seconds
  }

  async sync(force = false) {
    try {
      const nowTime = Date.now();
      const now = new Date();
      const localDateKey = `${now.getFullYear()}-${String(
        now.getMonth() + 1,
      ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const dateChanged = this.lastSyncedLocalDate !== localDateKey;

      if (
        !force &&
        !dateChanged &&
        nowTime - this.lastSyncTime < this.MIN_SYNC_INTERVAL
      ) {
        if (__DEV__) console.log("Skipping Widget Sync (Throttled)");
        return;
      }

      // 1. Calculate Top Date (Gregorian Urdu)
      const dayNameEng = now.toLocaleDateString("en-US", { weekday: "long" });
      const monthNameEng = now.toLocaleDateString("en-US", { month: "long" });
      const dateNum = now.getDate();

      const dayNameUrdu =
        /** @type {Record<string, string>} */ (urduDays)[dayNameEng] ||
        dayNameEng;
      const monthNameUrdu =
        /** @type {Record<string, string>} */ (urduMonths)[monthNameEng] ||
        monthNameEng;

      const topDateText = `${dayNameUrdu} ${dateNum} ${monthNameUrdu}`;

      // 2. Calculate Hijri Date
      const dateData = await DateService.getDateData(now, true);
      let hijriDateText = dateData?.hijri || "";

      if (!hijriDateText) {
        hijriDateText = DateService.getOfflineHijriDate(now);
      }

      hijriDateText = formatHijriDateUrdu(hijriDateText);

      // 3. Save to Shared Preferences
      await DefaultPreference.setName(APP_CONFIG.SHARED_PREFS_NAME);
      await DefaultPreference.set(APP_CONFIG.WIDGET_KEYS.TOP_DATE, topDateText);
      await DefaultPreference.set(
        APP_CONFIG.WIDGET_KEYS.HIJRI_DATE,
        hijriDateText,
      );

      this.lastSyncTime = Date.now();
      this.lastSyncedLocalDate = localDateKey;
      if (__DEV__) console.log("Widget Data Synced:", topDateText, hijriDateText);

      // 4. Force Widget Update
      if (NativeModules.WidgetHelper) {
        NativeModules.WidgetHelper.forceUpdate();
        if (__DEV__) console.log("Widget Update Triggered via Native Module");
      } else {
        console.warn("WidgetHelper Native Module not found");
      }
    } catch (error) {
      console.warn("Failed to sync widget data:", error);
    }
  }
}

export default new WidgetSyncService();
