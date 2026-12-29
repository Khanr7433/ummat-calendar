import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { COLORS } from "../../constants/colors";
import { TYPOGRAPHY } from "../../constants/typography";
import { LAYOUT } from "../../constants/layout";
import { SNOOZE_OPTIONS } from "../../constants/reminderConfig";
import PressableScale from "../ui/PressableScale";

export default function SnoozeSection({ snoozeMinutes, onSelect }) {
  return (
    <View style={styles.track}>
      {SNOOZE_OPTIONS.map((min) => {
        const isActive = snoozeMinutes === min;
        return (
          <PressableScale
            key={min}
            style={[styles.segment, isActive && styles.segmentActive]}
            onPress={() => onSelect(min)}
            accessibilityRole="button"
            accessibilityLabel={`Snooze for ${min} minutes`}
            accessibilityState={{ selected: isActive }}
          >
            <Text style={[styles.text, isActive && styles.textActive]}>
              {min}m
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    backgroundColor: COLORS.inputBg,
    borderRadius: LAYOUT.radius.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 3,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 32,
    paddingVertical: 5,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentActive: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  text: {
    ...TYPOGRAPHY.meta,
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  textActive: {
    color: COLORS.primary,
  },
});
