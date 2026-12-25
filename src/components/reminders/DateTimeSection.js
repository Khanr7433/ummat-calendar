import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../constants/colors";
import { TYPOGRAPHY } from "../../constants/typography";
import { LAYOUT } from "../../constants/layout";
import PressableScale from "../ui/PressableScale";

export default function DateTimeSection({ date, onDatePress, onTimePress }) {
  return (
    <View style={styles.dateTimeRow}>
      <PressableScale
        style={styles.dateTimeCard}
        onPress={onDatePress}
        accessibilityRole="button"
        accessibilityLabel="Select date"
      >
        <View style={styles.iconBox}>
          <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.cardLabel}>Date</Text>
          <Text style={styles.cardValue}>
            {date.toLocaleDateString("en-GB")}
          </Text>
        </View>
      </PressableScale>

      <PressableScale
        style={styles.dateTimeCard}
        onPress={onTimePress}
        accessibilityRole="button"
        accessibilityLabel="Select time"
      >
        <View style={[styles.iconBox, { backgroundColor: COLORS.successBg }]}>
          <Ionicons name="time-outline" size={16} color={COLORS.success} />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.cardLabel}>Time</Text>
          <Text style={styles.cardValue}>
            {date.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            })}
          </Text>
        </View>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  dateTimeRow: {
    flexDirection: "row",
    gap: LAYOUT.spacing.s,
  },
  dateTimeCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    paddingHorizontal: LAYOUT.spacing.sm,
    paddingVertical: 10,
    borderRadius: LAYOUT.radius.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: LAYOUT.radius.sm,
    backgroundColor: COLORS.primaryBg,
    justifyContent: "center",
    alignItems: "center",
  },
  textWrap: {
    flex: 1,
  },
  cardLabel: {
    ...TYPOGRAPHY.badge,
    color: COLORS.textTertiary,
  },
  cardValue: {
    ...TYPOGRAPHY.cardTitle,
    fontVariant: ["tabular-nums"],
    fontSize: 13,
    marginTop: 1,
  },
});
