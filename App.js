import React, { useState, useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import CustomSplashScreen from "./src/screens/CustomSplashScreen";
import HomeScreen from "./src/screens/HomeScreen";
import ErrorBoundary from "./src/components/ErrorBoundary";
import { AppProvider } from "./src/context/AppContext";
import { ReminderService } from "./src/services/ReminderService";
import { registerBackgroundSync } from "./src/services/BackgroundSync";
import DailyNotificationService from "./src/services/DailyNotificationService";
import { checkAppUpdate } from "./src/services/InAppUpdate";

export default function App() {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    const cleanupListener = ReminderService.initialize();

    const init = async () => {
      await ReminderService.rescheduleAllReminders();
      await DailyNotificationService.refresh();
      await registerBackgroundSync();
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
