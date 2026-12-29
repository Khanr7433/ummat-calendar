import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { TYPOGRAPHY } from "../constants/typography";
import { COLORS } from "../constants/colors";
import { LAYOUT } from "../constants/layout";
import { useScreenDimensions } from "../hooks/useScreenDimensions";
import { openSafeUrl } from "../utils/linkingUtils";
import PressableScale from "./ui/PressableScale";

export default function PrivacyView() {
  const { isTablet, contentMaxWidth } = useScreenDimensions();
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.scrollContent,
        isTablet && { maxWidth: contentMaxWidth, alignSelf: "center", width: "100%" },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.intro}>
        Your privacy is important to us. This policy explains how Ummat Calendar
        handles your data.
      </Text>

      <Section title="DATA COLLECTION & STORAGE">
        <Text style={styles.paragraph}>
          We do not collect, transmit, or store any personal data on external
          servers. All reminders, preferences, and settings are stored locally
          on your device and removed if you uninstall the app.
        </Text>
      </Section>

      <Section title="LOCATION">
        <Text style={styles.paragraph}>
          We do not access your device GPS. To match the printed Ummat Calendar
          (Indian moon sighting), the app uses a standard default location in
          India sent to the{" "}
          <Text style={styles.boldText}>Aladhan API</Text>.
        </Text>
      </Section>

      <Section title="THIRD-PARTY SERVICES">
        <Text style={styles.paragraph}>
          <Text style={styles.boldText}>Aladhan API</Text> provides Hijri date
          conversion data. Use of that API is governed by its own privacy
          policy.
        </Text>
      </Section>

      <Section title="PERMISSIONS">
        <Text style={styles.subTitle}>Notifications</Text>
        <Text style={[styles.paragraph, { marginBottom: 8 }]}>
          Used strictly for local reminders you create and daily Hijri/Gregorian
          date updates generated on your device.
        </Text>
        <Text style={styles.subTitle}>Alarms & Reminders</Text>
        <Text style={styles.paragraph}>
          On Android 12 and above, exact alarm permission ensures reminders ring
          precisely at the time you set.
        </Text>
      </Section>

      <Section title="CONTACT">
        <Text style={[styles.paragraph, { marginBottom: 8 }]}>
          Questions about this policy? Mention "Ummat Calendar Privacy" in the
          subject line.
        </Text>
        <PressableScale
          style={styles.emailPill}
          onPress={() => void openSafeUrl("mailto:baitululoompune@gmail.com")}
          accessibilityRole="link"
          accessibilityLabel="Email baitululoompune@gmail.com"
        >
          <Text style={styles.emailText}>baitululoompune@gmail.com</Text>
        </PressableScale>
      </Section>
    </ScrollView>
  );
}

const Section = ({ title, children }) => (
  <View style={styles.sectionBlock}>
    <Text style={styles.sectionLabel}>{title}</Text>
    <View style={styles.card}>{children}</View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: LAYOUT.spacing.m,
    paddingBottom: LAYOUT.spacing.xxl,
  },
  intro: {
    ...TYPOGRAPHY.bodySecondary,
    marginBottom: LAYOUT.spacing.m,
    marginLeft: 2,
  },
  sectionBlock: {
    marginBottom: LAYOUT.spacing.m,
  },
  sectionLabel: {
    ...TYPOGRAPHY.sectionHeader,
    marginBottom: 6,
    marginLeft: 2,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.radius.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: LAYOUT.spacing.sm,
  },
  subTitle: {
    ...TYPOGRAPHY.cardTitle,
    fontSize: 13,
    marginBottom: 2,
  },
  paragraph: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  boldText: {
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  emailPill: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.primaryBg,
    borderRadius: LAYOUT.radius.sm,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  emailText: {
    ...TYPOGRAPHY.caption,
    fontWeight: "600",
    color: COLORS.primary,
  },
});
