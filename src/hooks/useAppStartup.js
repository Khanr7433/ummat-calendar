// @ts-check

import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import CalendarManifestService from "../services/CalendarManifestService";
import { pruneStalePdfs } from "../services/PdfPrefetchService";
import DateService from "../services/DateService";
import WidgetSyncService from "../services/WidgetSyncService";

/**
 * @param {{
 *   loadDailyNotificationSettings: () => Promise<void>,
 *   applyManifest: (manifest: unknown) => void,
 *   refreshCurrentCalendar: () => void
 * }} dependencies
 */
export function useAppStartup({
  loadDailyNotificationSettings,
  applyManifest,
  refreshCurrentCalendar,
}) {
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

  const refreshRemoteManifest = useCallback(async () => {
    const remoteManifest = await CalendarManifestService.fetchRemoteManifest();
    if (remoteManifest) {
      applyManifest(remoteManifest);
      void pruneStalePdfs(remoteManifest);
    }
  }, [applyManifest]);

  useEffect(() => {
    void WidgetSyncService.sync();

    const loadData = async () => {
      const [, dateData, cachedManifest] = await Promise.all([
        loadDailyNotificationSettings(),
        DateService.getDateData(new Date(), true),
        CalendarManifestService.loadCachedManifest(),
      ]);

      if (dateData) {
        setHeaderDate(dateData);
      }
      if (cachedManifest) {
        applyManifest(cachedManifest);
      }

      void refreshRemoteManifest();
    };

    void loadData();
  }, [applyManifest, loadDailyNotificationSettings, refreshRemoteManifest]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable) {
        DateService.getDateData(new Date(), true).then((dateData) => {
          if (dateData) {
            setHeaderDate(dateData);
            void WidgetSyncService.sync();
          }
        });

        void refreshRemoteManifest();
      }
    });

    return unsubscribe;
  }, [refreshRemoteManifest]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        refreshCurrentCalendar();
        void WidgetSyncService.sync();
      }
    });

    return () => subscription.remove();
  }, [refreshCurrentCalendar]);

  return { headerDate };
}
