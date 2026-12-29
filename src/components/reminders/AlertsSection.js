import React from "react";
import { View, Text, StyleSheet } from "react-native";
import AppInput from "../ui/AppInput";
import PressableScale from "../ui/PressableScale";
import { COLORS } from "../../constants/colors";
import { TYPOGRAPHY } from "../../constants/typography";
import { LAYOUT } from "../../constants/layout";
import { ALERT_OPTIONS, ALERT_TYPES } from "../../constants/reminderConfig";

export default function AlertsSection({
  selectedAlerts,
  onToggleAlert,
  customDays,
  onCustomDaysChange,
}) {
  const hasCustom = selectedAlerts.some((a) =>
    a.startsWith(ALERT_TYPES.CUSTOM_PREFIX),
  );

  return (
    <View>
      <View style={styles.alertOptionsContainer}>
        {ALERT_OPTIONS.map((option) => {
          const isSelected = selectedAlerts.some(
            (a) =>
              a === option.id ||
              (option.id === ALERT_TYPES.CUSTOM &&
                a.startsWith(ALERT_TYPES.CUSTOM_PREFIX)),
          );
          return (
            <PressableScale
              key={option.id}
              style={[styles.alertChip, isSelected && styles.alertChipActive]}
              onPress={() => onToggleAlert(option.id)}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityState={{ selected: isSelected }}
            >
              <Text
                style={[
                  styles.alertChipText,
                  isSelected && styles.alertChipTextActive,
                ]}
              >
                {option.label}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      {hasCustom && (
        <View style={styles.customDaysRow}>
          <Text style={styles.customLabel}>Notify</Text>
          <AppInput
            value={customDays}
            onChangeText={(text) => {
              const numeric = text.replace(/[^0-9]/g, "");
              onCustomDaysChange(numeric || "1");
            }}
            keyboardType="number-pad"
            maxLength={3}
            accessibilityLabel="Custom days before reminder"
            style={styles.daysInput}
            containerStyle={{ marginBottom: 0 }}
          />
          <Text style={styles.customLabel}>days before</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  alertOptionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  alertChip: {
    minHeight: LAYOUT.heights.chip,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: LAYOUT.radius.sm,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  alertChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  alertChipText: {
    ...TYPOGRAPHY.caption,
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textSecondary,
  },
  alertChipTextActive: {
    color: COLORS.white,
    fontWeight: "600",
  },
  customDaysRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  daysInput: {
    width: 56,
    minHeight: 36,
    paddingVertical: 6,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  customLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
  },
});
