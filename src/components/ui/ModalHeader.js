import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TOPOGRAPHY } from "../../constants/typography";
import { COLORS } from "../../constants/colors";
import { LAYOUT } from "../../constants/layout";

export default function ModalHeader({
  title,
  leftIcon,
  onLeftPress,
  rightIcon,
  onRightPress,
}) {
  return (
    <View style={styles.header}>
      {leftIcon && (
        <TouchableOpacity
          onPress={onLeftPress}
          style={styles.leftButton}
          accessibilityRole="button"
          accessibilityLabel={leftIcon === "arrow-back" ? "Go back" : leftIcon}
        >
          <Ionicons name={leftIcon} size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
      )}

      <Text style={styles.headerTitle}>{title}</Text>

      {rightIcon && (
        <TouchableOpacity
          onPress={onRightPress}
          style={styles.rightButton}
          accessibilityRole="button"
          accessibilityLabel={rightIcon === "add" ? "Add reminder" : rightIcon}
        >
          <Ionicons name={rightIcon} size={30} color={COLORS.textPrimary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: LAYOUT.spacing.m + LAYOUT.spacing.xs / 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    position: "relative",
    backgroundColor: COLORS.background, // Fixed: Use off-white background
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 2,
    elevation: 1,
    marginBottom: 4,
  },
  headerTitle: {
    ...TOPOGRAPHY.headerTitle,
    textAlign: "center",
  },
  leftButton: {
    position: "absolute",
    left: 16,
    padding: 4,
  },
  rightButton: {
    position: "absolute",
    right: 16,
    padding: 4,
  },
});
