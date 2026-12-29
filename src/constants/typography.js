import { COLORS } from "./colors";

export const TYPOGRAPHY = {
  // Headings
  h1: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.4,
    lineHeight: 28,
    color: COLORS.textPrimary,
  },
  h2: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.35,
    lineHeight: 24,
    color: COLORS.textPrimary,
  },
  h3: {
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: -0.2,
    lineHeight: 20,
    color: COLORS.textPrimary,
  },

  // Semantic
  headerTitle: {
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: -0.3,
    lineHeight: 20,
    color: COLORS.textPrimary,
  },

  // Content
  body: {
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    color: COLORS.textPrimary,
  },
  bodySecondary: {
    fontSize: 13,
    fontWeight: "400",
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  caption: {
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
    color: COLORS.textTertiary,
  },
  meta: {
    fontSize: 11,
    fontWeight: "500",
    lineHeight: 14,
    color: COLORS.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  badge: {
    fontSize: 10,
    fontWeight: "600",
    lineHeight: 13,
    letterSpacing: 0.1,
    color: COLORS.textSecondary,
  },
  status: {
    fontSize: 11,
    fontWeight: "600",
    lineHeight: 14,
    color: COLORS.textPrimary,
  },

  // UI Elements
  label: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.1,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  input: {
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    color: COLORS.textPrimary,
  },
  button: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: -0.1,
  },

  // Cards & Lists
  cardTitle: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: -0.15,
    lineHeight: 19,
    color: COLORS.textPrimary,
  },
  cardSubtitle: {
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.7,
    textTransform: "uppercase",
    color: COLORS.textTertiary,
  },
  chip: {
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
    color: COLORS.textSecondary,
  },
  compactTitle: {
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 17,
    letterSpacing: -0.15,
    color: COLORS.textPrimary,
  },
  tabular: {
    fontVariant: ["tabular-nums"],
  },
};

// Backward-compatible alias for existing imports
export const TOPOGRAPHY = TYPOGRAPHY;
