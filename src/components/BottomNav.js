import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../constants/colors";
import { TOPOGRAPHY } from "../constants/typography";
import { LAYOUT } from "../constants/layout";

import { useApp } from "../context/AppContext";

const BottomNav = () => {
  const { openReminders, openSettings } = useApp();
  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.navItem}
        onPress={openReminders}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Open Reminders"
      >
        <Ionicons
          name="notifications-outline"
          size={24}
          color={COLORS.textPrimary}
        />
        <Text style={styles.navLabel}>Reminders</Text>
      </TouchableOpacity>

      <View style={styles.divider} />

      <TouchableOpacity
        style={styles.navItem}
        onPress={openSettings}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Open Settings"
      >
        <Ionicons
          name="settings-outline"
          size={24}
          color={COLORS.textPrimary}
        />
        <Text style={styles.navLabel}>Settings</Text>
      </TouchableOpacity>
    </View>
  );
};

export default React.memo(BottomNav);

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "center",
    backgroundColor: COLORS.background,
    paddingTop: LAYOUT.spacing.s,
    paddingBottom: Platform.OS === "ios" ? 0 : LAYOUT.spacing.s,

    borderTopWidth: 1,
    borderTopColor: COLORS.border,

    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 8,
  },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  navLabel: {
    ...TOPOGRAPHY.label,
    color: COLORS.textPrimary,
    letterSpacing: 0.2,
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: COLORS.border,
  },
});
