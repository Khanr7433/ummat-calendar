import React, { useState, useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import CustomSplashScreen from "./src/screens/CustomSplashScreen";
import HomeScreen from "./src/screens/HomeScreen";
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
      <AppProvider>
        <HomeScreen />
      </AppProvider>
      {!appIsReady && (
        <CustomSplashScreen onFinish={() => setAppIsReady(true)} />
      )}
    </SafeAreaProvider>
  );
}
