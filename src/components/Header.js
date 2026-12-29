import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TYPOGRAPHY } from "../constants/typography";
import { COLORS } from "../constants/colors";
import { LAYOUT } from "../constants/layout";
import { useCalendar, useUIModals } from "../context/AppContext";
import { useScreenDimensions } from "../hooks/useScreenDimensions";
import PressableScale from "./ui/PressableScale";

function Header({ monthName, hasBackImage, topInset, onPressDate }) {
  const { showBack, toggleFlip, headerDate } = useCalendar();
  const { openMonthSelector } = useUIModals();
  const { isCompact, isTablet, contentMaxWidth } = useScreenDimensions();

  return (
    <View style={[styles.headerOuter, { paddingTop: topInset + 8 }]}>
      <View
        style={[
          styles.headerInner,
          isCompact && styles.headerInnerCompact,
          isTablet && { maxWidth: contentMaxWidth + 80 },
        ]}
      >
        <View style={styles.leftContainer}>
          <PressableScale
            style={[styles.selectorPill, isCompact && styles.pillCompact]}
            onPress={openMonthSelector}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            accessibilityRole="button"
            accessibilityLabel={`Select month, currently ${monthName || "none"}`}
          >
            <Text style={styles.selectorText} numberOfLines={1}>
              {monthName ? monthName.slice(0, 3) : "Month"}
            </Text>
            <Ionicons name="chevron-down" size={14} color={COLORS.primary} />
          </PressableScale>
        </View>

        <View style={styles.centerContainer}>
          {headerDate?.hijri ? (
            <PressableScale
              style={styles.dateButton}
              onPress={onPressDate}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Jump to today, ${headerDate.hijri}, ${headerDate.gregorian}`}
            >
              <Text
                style={styles.hijriDate}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
              >
                {headerDate.hijri}
              </Text>
              <Text
                style={styles.gregorianDate}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
              >
                {headerDate.gregorian}
              </Text>
            </PressableScale>
          ) : null}
        </View>

        <View style={styles.rightContainer}>
          {hasBackImage && (
            <PressableScale
              style={[
                styles.flipPill,
                isCompact && styles.pillCompact,
                showBack && styles.flipPillActive,
              ]}
              onPress={toggleFlip}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              accessibilityRole="button"
              accessibilityLabel={
                showBack
                  ? "Show front side of calendar"
                  : "Show back side of calendar"
              }
            >
              <Ionicons
                name={showBack ? "layers" : "repeat"}
                size={14}
                color={showBack ? COLORS.white : COLORS.primary}
              />
              <Text
                style={[styles.flipText, showBack && styles.flipTextActive]}
              >
                {showBack ? "Front" : "Back"}
              </Text>
            </PressableScale>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerOuter: {
    width: "100%",
    paddingBottom: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    zIndex: 10,
    alignItems: "center",
  },
  headerInner: {
    width: "100%",
    paddingHorizontal: LAYOUT.spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerInnerCompact: {
    paddingHorizontal: LAYOUT.spacing.s,
  },
  leftContainer: {
    flexShrink: 0,
    alignItems: "flex-start",
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  rightContainer: {
    flexShrink: 0,
    alignItems: "flex-end",
  },
  selectorPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 32,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: LAYOUT.radius.pill,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillCompact: {
    paddingHorizontal: 8,
    gap: 3,
  },
  selectorText: {
    ...TYPOGRAPHY.h3,
    fontSize: 13,
    lineHeight: 16,
    color: COLORS.textPrimary,
  },
  dateButton: {
    alignItems: "center",
    paddingVertical: 2,
    paddingHorizontal: 4,
    maxWidth: "100%",
  },
  hijriDate: {
    ...TYPOGRAPHY.meta,
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 15,
    color: COLORS.textPrimary,
  },
  gregorianDate: {
    ...TYPOGRAPHY.meta,
    fontSize: 11,
    fontWeight: "500",
    lineHeight: 14,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  flipPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 32,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: LAYOUT.radius.pill,
    backgroundColor: COLORS.primaryBg,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  flipPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  flipText: {
    ...TYPOGRAPHY.badge,
    fontSize: 12,
    color: COLORS.primary,
  },
  flipTextActive: {
    color: COLORS.white,
  },
});

export default React.memo(Header);
