import React from "react";
import { View, Text, StyleSheet, Image, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { TYPOGRAPHY } from "../constants/typography";
import { COLORS } from "../constants/colors";
import { LAYOUT } from "../constants/layout";
import { useScreenDimensions } from "../hooks/useScreenDimensions";
import { openSafeUrl } from "../utils/linkingUtils";
import PressableScale from "./ui/PressableScale";

export default function MenuView({ onAboutPress, onPrivacyPress }) {
  const { isTablet, contentMaxWidth } = useScreenDimensions();

  const socialLinks = [
    {
      icon: "logo-youtube",
      label: "YouTube",
      color: "#FF0000",
      url: "https://www.youtube.com/@MadrasaBaitulUloomPune",
    },
    {
      icon: "logo-instagram",
      label: "Instagram",
      color: "#E1306C",
      url: "https://www.instagram.com/baitul_uloom_kondhwa_pune/",
    },
    {
      icon: "paper-plane",
      label: "Telegram",
      color: "#0088CC",
      url: "https://t.me/mbupofficial",
    },
    {
      icon: "logo-facebook",
      label: "Facebook",
      color: "#1877F2",
      url: "https://facebook.com/baitul.uloom.1",
    },
    {
      icon: "logo-twitter",
      label: "Twitter",
      color: "#1DA1F2",
      url: "https://twitter.com/BaitulUloom2003",
    },
    {
      icon: "logo-whatsapp",
      label: "WhatsApp",
      color: "#25D366",
      url: "https://chat.whatsapp.com/KMXlF6CoOme4yBa15mHgMC",
    },
  ];

  const handleLink = (url) => {
    void openSafeUrl(url);
  };
  const version =
    Constants.expoConfig?.version ?? Constants.manifest?.version ?? "1.0.0";

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContent,
        isTablet && { maxWidth: contentMaxWidth, alignSelf: "center", width: "100%" },
      ]}
    >
      <View style={styles.brandCard}>
        <View style={styles.logoBox}>
          <Image
            source={require("../../assets/icon.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.appName}>Ummat Calendar</Text>
        <View style={styles.brandDivider} />
        <Text style={styles.brandOrg}>
          MADRASA BAITUL ULOOM · KONDHWA, PUNE
        </Text>
        <View style={styles.versionBadge}>
          <Text style={styles.versionText}>v{version}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>INFORMATION</Text>
      <View style={styles.group}>
        <MenuItem
          icon="information-circle-outline"
          label="About Us"
          onPress={onAboutPress}
        />
        <MenuItem
          icon="shield-checkmark-outline"
          label="Privacy Policy"
          onPress={onPrivacyPress}
        />
        <MenuItem
          icon="mail-outline"
          label="Contact Us"
          onPress={() => handleLink("mailto:baitululoompune@gmail.com")}
          iconColor={COLORS.primary}
          isLast
        />
      </View>

      <Text style={styles.sectionTitle}>COMMUNITY</Text>
      <View style={styles.socialGrid}>
        {socialLinks.map((social) => (
          <PressableScale
            key={social.label}
            style={styles.socialCard}
            onPress={() => handleLink(social.url)}
            accessibilityRole="link"
            accessibilityLabel={`Open ${social.label}`}
          >
            <Ionicons name={social.icon} size={26} color={social.color} />
            <Text style={styles.socialLabel} numberOfLines={1}>
              {social.label}
            </Text>
          </PressableScale>
        ))}
      </View>

      <Text style={styles.footerText}>
        © {new Date().getFullYear()} Ummat Calendar
      </Text>
    </ScrollView>
  );
}

const MenuItem = ({ icon, label, value, onPress, iconColor, isLast }) => (
  <PressableScale
    style={[styles.menuItem, !isLast && styles.menuItemBorder]}
    onPress={onPress}
    scaleTo={0.99}
    accessibilityRole="button"
    accessibilityLabel={label}
  >
    <View style={styles.menuItemLeft}>
      <View style={styles.iconBox}>
        <Ionicons
          name={icon}
          size={17}
          color={iconColor || COLORS.textPrimary}
        />
      </View>
      <Text style={styles.menuLabel}>{label}</Text>
    </View>
    <View style={styles.menuItemRight}>
      {value ? (
        <Text style={styles.menuValue} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      <Ionicons name="chevron-forward" size={15} color={COLORS.textTertiary} />
    </View>
  </PressableScale>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: LAYOUT.spacing.m,
    paddingTop: LAYOUT.spacing.m,
    paddingBottom: LAYOUT.spacing.xxl,
  },
  brandCard: {
    width: "100%",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.radius.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: LAYOUT.spacing.xl,
    paddingHorizontal: LAYOUT.spacing.m,
    marginBottom: LAYOUT.spacing.l,
  },
  logoBox: {
    width: 88,
    height: 88,
    borderRadius: LAYOUT.radius.lg,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: LAYOUT.spacing.sm,
  },
  logo: {
    width: 70,
    height: 70,
  },
  appName: {
    ...TYPOGRAPHY.h2,
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
    textAlign: "center",
  },
  brandDivider: {
    width: 28,
    height: 2,
    borderRadius: LAYOUT.radius.pill,
    backgroundColor: COLORS.primary,
    marginVertical: 10,
  },
  brandOrg: {
    ...TYPOGRAPHY.sectionHeader,
    fontSize: 11,
    letterSpacing: 0.9,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginBottom: 12,
  },
  versionBadge: {
    backgroundColor: COLORS.primaryBg,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderRadius: LAYOUT.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  versionText: {
    ...TYPOGRAPHY.meta,
    color: COLORS.primaryDark,
    fontWeight: "600",
  },
  sectionTitle: {
    ...TYPOGRAPHY.sectionHeader,
    marginBottom: 6,
    marginLeft: 4,
  },
  group: {
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.radius.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    marginBottom: LAYOUT.spacing.l,
  },
  menuItem: {
    minHeight: 46,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: LAYOUT.spacing.sm,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.inputBg,
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  menuItemRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: 150,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: LAYOUT.radius.sm,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: {
    ...TYPOGRAPHY.body,
    fontWeight: "500",
  },
  menuValue: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
  },
  socialGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
    marginBottom: LAYOUT.spacing.xl,
  },
  socialCard: {
    width: "31.5%",
    minHeight: 66,
    paddingVertical: 10,
    borderRadius: LAYOUT.radius.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  socialLabel: {
    ...TYPOGRAPHY.meta,
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
  footerText: {
    ...TYPOGRAPHY.meta,
    textAlign: "center",
    color: COLORS.textTertiary,
  },
});
