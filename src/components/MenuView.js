import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Image, Linking, ScrollView } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { TYPOGRAPHY } from "../constants/typography";
import { COLORS } from "../constants/colors";
import { LAYOUT } from "../constants/layout";
import { REMINDER_CONFIG } from "../constants/reminderConfig";
import PressableScale from "./ui/PressableScale";

export default function MenuView({
  onAboutPress,
  onPrivacyPress,
  onSoundPress,
}) {
  const [defaultSoundLabel, setDefaultSoundLabel] = useState("Classic Alarm");

  useEffect(() => {
    AsyncStorage.getItem(REMINDER_CONFIG.SOUND_PREF_KEY)
      .then((id) => {
        if (!id) return;
        const found = REMINDER_CONFIG.SOUNDS.find((s) => s.id === id);
        if (found) setDefaultSoundLabel(found.label);
      })
      .catch(() => {});
  }, []);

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

  const handleLink = (url) => Linking.openURL(url);
  const version =
    Constants.expoConfig?.version ?? Constants.manifest?.version ?? "1.0.0";

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.brandRow}>
        <View style={styles.logoBox}>
          <Image
            source={require("../../assets/icon.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <View style={styles.brandMeta}>
          <Text style={styles.appName}>Ummat Calendar</Text>
          <Text style={styles.brandSub}>
            Madrasa Baitul Uloom · v{version}
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>PREFERENCES</Text>
      <View style={styles.group}>
        <MenuItem
          icon="musical-notes-outline"
          label="Default Sound"
          value={defaultSoundLabel}
          onPress={onSoundPress}
          isLast
        />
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
      <View style={styles.socialRow}>
        {socialLinks.map((social) => (
          <PressableScale
            key={social.label}
            style={styles.socialCard}
            onPress={() => handleLink(social.url)}
            accessibilityRole="link"
            accessibilityLabel={`Open ${social.label}`}
          >
            <Ionicons name={social.icon} size={20} color={social.color} />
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
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.radius.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: LAYOUT.spacing.sm,
    gap: 12,
    marginBottom: LAYOUT.spacing.l,
  },
  logoBox: {
    width: 44,
    height: 44,
    borderRadius: LAYOUT.radius.sm,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 32,
    height: 32,
  },
  brandMeta: {
    flex: 1,
  },
  appName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
  },
  brandSub: {
    ...TYPOGRAPHY.meta,
    color: COLORS.textSecondary,
    marginTop: 2,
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
    height: 46,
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
  socialRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: LAYOUT.spacing.xl,
  },
  socialCard: {
    flex: 1,
    height: 44,
    borderRadius: LAYOUT.radius.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  footerText: {
    ...TYPOGRAPHY.meta,
    textAlign: "center",
    color: COLORS.textTertiary,
  },
});
