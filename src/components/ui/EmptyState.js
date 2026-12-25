import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TYPOGRAPHY } from "../../constants/typography";
import { COLORS } from "../../constants/colors";
import { LAYOUT } from "../../constants/layout";

export default function EmptyState({
  text,
  icon = "calendar-outline",
  children,
}) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={22} color={COLORS.primary} />
      </View>
      <Text style={styles.emptyText}>{text}</Text>
      {children && <Text style={styles.emptySubText}>{children}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: LAYOUT.spacing.xl,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: LAYOUT.radius.md,
    backgroundColor: COLORS.primaryBg,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: LAYOUT.spacing.sm,
  },
  emptyText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
    marginBottom: 4,
    textAlign: "center",
  },
  emptySubText: {
    ...TYPOGRAPHY.bodySecondary,
    color: COLORS.textTertiary,
    textAlign: "center",
  },
});
