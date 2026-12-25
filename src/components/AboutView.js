import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { TYPOGRAPHY } from "../constants/typography";
import { COLORS } from "../constants/colors";
import { LAYOUT } from "../constants/layout";
import { useScreenDimensions } from "../hooks/useScreenDimensions";

const SECTIONS = [
  {
    title: "DESCRIPTION",
    body: "Dear Users,\nAssalamualikum Warahmatullahi wa barakatuh.\nIn view of the importance of religious education and the need of Ummat-e-Muslima this madrasa was started in 2003, and Modern Education was later added alongside it.",
  },
  {
    title: "VISION",
    body: "The primary objective of this Madrasa is to nurture scholars rooted in religious knowledge who are skilled and economically self-sufficient, serving the community voluntarily.",
  },
  {
    title: "EDUCATIONAL FACULTIES",
    body: "Complete religious education including Diniyat, Hifz, Tajweed, and Aalimiyat, along with Daur-e-Hadees, Mufti, and Qazi programs.",
  },
  {
    title: "ESTABLISHED AT",
    body: "Sr. No. 42, Kondhwa Khurd, Pune-48, Maharashtra, India.",
  },
];

export default function AboutView() {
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
      <View style={styles.headerCard}>
        <Text style={styles.headerTitle}>Baitul Uloom Kondhwa, Pune</Text>
        <Text style={styles.headerMeta}>Est. 2003 · Pune-48</Text>
      </View>

      {SECTIONS.map((section) => (
        <View key={section.title} style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>{section.title}</Text>
          <View style={styles.card}>
            <Text style={styles.paragraph}>{section.body}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: LAYOUT.spacing.m,
    paddingBottom: LAYOUT.spacing.xxl,
  },
  headerCard: {
    backgroundColor: COLORS.primaryBg,
    borderRadius: LAYOUT.radius.md,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    padding: LAYOUT.spacing.m,
    marginBottom: LAYOUT.spacing.l,
  },
  headerTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primaryDark,
  },
  headerMeta: {
    ...TYPOGRAPHY.meta,
    color: COLORS.primary,
    marginTop: 2,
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
  paragraph: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
});
