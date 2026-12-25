import React from "react";
import { Text, StyleSheet } from "react-native";
import { TYPOGRAPHY } from "../../constants/typography";
import { COLORS } from "../../constants/colors";
import { LAYOUT } from "../../constants/layout";
import PressableScale from "./PressableScale";

export default function AppButton({
  title,
  onPress,
  variant = "primary",
  style,
  disabled = false,
}) {
  const variantStyles = {
    primary: [styles.primaryBtn, styles.primaryText],
    secondary: [styles.secondaryBtn, styles.secondaryText],
    ghost: [styles.ghostBtn, styles.ghostText],
    destructive: [styles.destructiveBtn, styles.destructiveText],
  };
  const [btnStyle, textStyle] = variantStyles[variant] || variantStyles.primary;

  return (
    <PressableScale
      style={[styles.baseBtn, btnStyle, style]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <Text style={[styles.baseText, textStyle]}>{title}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  baseBtn: {
    height: LAYOUT.heights.button,
    paddingHorizontal: LAYOUT.spacing.m,
    borderRadius: LAYOUT.radius.md,
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  baseText: {
    ...TYPOGRAPHY.button,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
  },
  primaryText: {
    color: COLORS.white,
  },
  secondaryBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secondaryText: {
    color: COLORS.textPrimary,
  },
  ghostBtn: {
    backgroundColor: "transparent",
  },
  ghostText: {
    color: COLORS.primary,
  },
  destructiveBtn: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBg,
  },
  destructiveText: {
    color: COLORS.danger,
  },
});
