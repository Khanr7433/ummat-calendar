import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TYPOGRAPHY } from "../../constants/typography";
import { COLORS } from "../../constants/colors";
import { LAYOUT } from "../../constants/layout";
import { formatReminderTime, getAlertLabel } from "../../utils/reminderUtils";
import PressableScale from "../ui/PressableScale";

export default function ReminderItem({ item, onEdit, onDelete }) {
  const isExpired = new Date(item.date) < new Date();

  return (
    <PressableScale
      onPress={() => onEdit(item)}
      scaleTo={0.985}
      style={[styles.container, isExpired && styles.expiredContainer]}
      accessibilityRole="button"
      accessibilityLabel={`Edit reminder ${item.title}`}
    >
      <View
        style={[styles.accentRail, isExpired && styles.expiredAccentRail]}
      />

      <View style={styles.contentColumn}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, isExpired && styles.expiredText]}
            numberOfLines={1}
          >
            {item.title}
          </Text>
          {isExpired && (
            <View style={styles.expiredBadge}>
              <Text style={styles.expiredBadgeText}>Past</Text>
            </View>
          )}
        </View>

        {item.description ? (
          <Text style={styles.description} numberOfLines={1}>
            {item.description}
          </Text>
        ) : null}

        <View style={styles.metaRow}>
          <View style={styles.timeInline}>
            <Ionicons
              name="time-outline"
              size={12}
              color={isExpired ? COLORS.textTertiary : COLORS.primary}
            />
            <Text style={[styles.timeText, isExpired && styles.timeExpired]}>
              {formatReminderTime(item.date)}
            </Text>
          </View>

          {!isExpired &&
            item.alerts &&
            item.alerts.map((alert) => (
              <View key={alert} style={styles.alertChip}>
                <Text style={styles.alertChipText}>{getAlertLabel(alert)}</Text>
              </View>
            ))}
        </View>
      </View>

      <PressableScale
        onPress={() => onDelete(item.id)}
        style={styles.deleteButton}
        hitSlop={10}
        scaleTo={0.92}
        accessibilityRole="button"
        accessibilityLabel={`Delete reminder ${item.title}`}
      >
        <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
      </PressableScale>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.radius.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: LAYOUT.spacing.s,
    overflow: "hidden",
    paddingRight: LAYOUT.spacing.sm,
  },
  expiredContainer: {
    backgroundColor: COLORS.surfaceAlt,
  },
  accentRail: {
    width: 3,
    alignSelf: "stretch",
    backgroundColor: COLORS.primary,
  },
  expiredAccentRail: {
    backgroundColor: COLORS.borderDark,
  },
  contentColumn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: LAYOUT.spacing.sm,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    ...TYPOGRAPHY.cardTitle,
    flex: 1,
  },
  expiredText: {
    color: COLORS.textTertiary,
    textDecorationLine: "line-through",
  },
  description: {
    ...TYPOGRAPHY.cardSubtitle,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  timeInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  timeText: {
    ...TYPOGRAPHY.meta,
    color: COLORS.textSecondary,
    fontWeight: "600",
  },
  timeExpired: {
    color: COLORS.textTertiary,
  },
  expiredBadge: {
    backgroundColor: COLORS.dangerBg,
    borderRadius: LAYOUT.radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  expiredBadgeText: {
    ...TYPOGRAPHY.badge,
    color: COLORS.danger,
  },
  alertChip: {
    backgroundColor: COLORS.primaryBg,
    borderRadius: LAYOUT.radius.sm,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  alertChipText: {
    ...TYPOGRAPHY.badge,
    color: COLORS.primary,
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: LAYOUT.radius.sm,
    backgroundColor: COLORS.dangerBg,
    alignItems: "center",
    justifyContent: "center",
  },
});
