import React, { useState, useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

import CustomSplashScreen from "./src/screens/CustomSplashScreen";
import HomeScreen from "./src/screens/HomeScreen";
import ErrorBoundary from "./src/components/ErrorBoundary";
import { AppProvider } from "./src/context/AppContext";
import { ReminderService } from "./src/services/ReminderService";
import { registerBackgroundSync } from "./src/services/BackgroundSync";
import DailyNotificationService from "./src/services/DailyNotificationService";
import { checkAppUpdate } from "./src/services/InAppUpdate";

const RESCHEDULE_META_KEY = "@ummat_last_reschedule_meta";

export default function App() {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    const cleanupListener = ReminderService.initialize();

    const setupNotifications = async () => {
      try {
        const currentMeta = JSON.stringify({
          version: Constants.expoConfig?.version ?? "0",
          tzOffset: new Date().getTimezoneOffset(),
        });
        const lastMeta = await AsyncStorage.getItem(RESCHEDULE_META_KEY);
        if (lastMeta !== currentMeta) {
          await ReminderService.rescheduleAllReminders();
          await AsyncStorage.setItem(RESCHEDULE_META_KEY, currentMeta);
        }
      } catch (e) {
        await ReminderService.rescheduleAllReminders();
      }
      await DailyNotificationService.refresh();
    };

    const init = async () => {
      await Promise.all([setupNotifications(), registerBackgroundSync()]);
      checkAppUpdate();
    };
    init();

    return () => {
      if (typeof cleanupListener === "function") {
        cleanupListener();
      }
    };
  }, []);

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <ErrorBoundary>
          <AppProvider>
            <HomeScreen />
          </AppProvider>
        </ErrorBoundary>
        {!appIsReady && (
          <CustomSplashScreen onFinish={() => setAppIsReady(true)} />
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: "relative",
  },
});
