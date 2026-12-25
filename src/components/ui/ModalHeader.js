import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TYPOGRAPHY } from "../../constants/typography";
import { COLORS } from "../../constants/colors";
import { LAYOUT } from "../../constants/layout";
import PressableScale from "./PressableScale";

export default function ModalHeader({
  title,
  leftIcon,
  onLeftPress,
  rightIcon,
  onRightPress,
}) {
  return (
    <View style={styles.header}>
      <View style={styles.sideSlot}>
        {leftIcon && (
          <PressableScale
            onPress={onLeftPress}
            style={styles.iconButton}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={leftIcon === "arrow-back" ? "Go back" : leftIcon}
          >
            <Ionicons name={leftIcon} size={20} color={COLORS.textPrimary} />
          </PressableScale>
        )}
      </View>

      <Text style={styles.headerTitle} numberOfLines={1}>
        {title}
      </Text>

      <View style={[styles.sideSlot, styles.rightSlot]}>
        {rightIcon && (
          <PressableScale
            onPress={onRightPress}
            style={[
              styles.iconButton,
              rightIcon === "add" && styles.addButton,
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={rightIcon === "add" ? "Add reminder" : rightIcon}
          >
            <Ionicons
              name={rightIcon}
              size={20}
              color={rightIcon === "add" ? COLORS.white : COLORS.textPrimary}
            />
          </PressableScale>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: LAYOUT.heights.header,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: LAYOUT.spacing.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sideSlot: {
    width: 44,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  rightSlot: {
    alignItems: "flex-end",
  },
  headerTitle: {
    ...TYPOGRAPHY.headerTitle,
    flex: 1,
    textAlign: "center",
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: LAYOUT.radius.sm,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  addButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
});
