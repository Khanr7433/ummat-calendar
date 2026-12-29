import { Dimensions, StyleSheet } from "react-native";

const { width, height } = Dimensions.get("window");

export const SCREEN_WIDTH = width;
export const SCREEN_HEIGHT = height;

export const LAYOUT = {
  smallDeviceHeight: 700,
  breakpoints: {
    compactWidth: 360,
    smallHeight: 700,
    shortHeight: 640,
    tabletWidth: 600,
    contentMaxWidth: 640,
    sheetMaxWidth: 480,
  },
  hairline: StyleSheet.hairlineWidth || 1,
  spacing: {
    xs: 4,
    s: 8,
    sm: 12,
    m: 16,
    l: 20,
    xl: 24,
    xxl: 32,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 20,
    pill: 999,
    // Backward-compatible aliases
    small: 8,
    medium: 12,
    large: 12,
    modal: 20,
  },
  heights: {
    button: 42,
    input: 42,
    header: 48,
    bottomBar: 54,
    chip: 32,
  },
  motion: {
    fastDurationMs: 140,
    normalDurationMs: 220,
    springTension: 280,
    springFriction: 22,
    pressedScale: 0.97,
  },
  calendarItem: {
    reducedImageHeightPercentage: "75%",
    fullImageHeightPercentage: "100%",
    smallDeviceMarginTop: 0,
  },
};
