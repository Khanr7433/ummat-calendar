import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../constants/colors";
import { TYPOGRAPHY } from "../constants/typography";
import { LAYOUT } from "../constants/layout";
import { useUIModals } from "../context/AppContext";
import { useScreenDimensions } from "../hooks/useScreenDimensions";
import PressableScale from "./ui/PressableScale";

const BottomNav = () => {
  const { openReminders, openSettings } = useUIModals();
  const { isTablet, contentMaxWidth } = useScreenDimensions();

  return (
    <View style={styles.outerBar}>
      <View
        style={[
          styles.innerRow,
          isTablet && { maxWidth: contentMaxWidth },
        ]}
      >
        <PressableScale
          style={styles.navItem}
          onPress={openReminders}
          scaleTo={0.96}
          accessibilityRole="button"
          accessibilityLabel="Open Reminders"
        >
          <View
            testID="bottom-nav-accent"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={styles.accentMarker}
          />
          <View style={styles.iconPill}>
            <Ionicons
              name="notifications-outline"
              size={18}
              color={COLORS.textPrimary}
            />
          </View>
          <Text style={styles.navLabel}>Reminders</Text>
        </PressableScale>

        <View style={styles.divider} />

        <PressableScale
          style={styles.navItem}
          onPress={openSettings}
          scaleTo={0.96}
          accessibilityRole="button"
          accessibilityLabel="Open Settings"
        >
          <View
            testID="bottom-nav-accent"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={styles.accentMarker}
          />
          <View style={styles.iconPill}>
            <Ionicons
              name="settings-outline"
              size={18}
              color={COLORS.textPrimary}
            />
          </View>
          <Text style={styles.navLabel}>Settings</Text>
        </PressableScale>
      </View>
    </View>
  );
};

export default React.memo(BottomNav);

const styles = StyleSheet.create({
  outerBar: {
    width: "100%",
    height: LAYOUT.heights.bottomBar,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  innerRow: {
    width: "100%",
    height: "100%",
    flexDirection: "row",
    alignItems: "center",
  },
  navItem: {
    flex: 1,
    height: "100%",
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  accentMarker: {
    position: "absolute",
    top: 4,
    width: 18,
    height: 2,
    borderRadius: LAYOUT.radius.pill,
    backgroundColor: COLORS.primaryLight,
  },
  iconPill: {
    width: 28,
    height: 28,
    borderRadius: LAYOUT.radius.sm,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  navLabel: {
    ...TYPOGRAPHY.cardTitle,
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  divider: {
    width: 1,
    height: 22,
    backgroundColor: COLORS.border,
  },
});
