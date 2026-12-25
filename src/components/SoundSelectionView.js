import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { REMINDER_CONFIG } from "../constants/reminderConfig";
import { COLORS } from "../constants/colors";
import { TYPOGRAPHY } from "../constants/typography";
import { LAYOUT } from "../constants/layout";
import AppButton from "./ui/AppButton";
import PressableScale from "./ui/PressableScale";

export default function SoundSelectionView({ onBack }) {
  const [selectedSound, setSelectedSound] = useState("default");

  useEffect(() => {
    AsyncStorage.getItem(REMINDER_CONFIG.SOUND_PREF_KEY)
      .then((sound) => setSelectedSound(sound || "default"))
      .catch(() => setSelectedSound("default"));
  }, []);

  const handleSelect = async (soundId) => {
    try {
      await AsyncStorage.setItem(REMINDER_CONFIG.SOUND_PREF_KEY, soundId);
      setSelectedSound(soundId);
    } catch (e) {
      console.error("Failed to save sound pref", e);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.subtitle}>
          Pre-selected automatically whenever you create a new reminder.
        </Text>

        <View style={styles.group}>
          {REMINDER_CONFIG.SOUNDS.map((sound, index) => {
            const isSelected = selectedSound === sound.id;
            const isLast = index === REMINDER_CONFIG.SOUNDS.length - 1;
            return (
              <PressableScale
                key={sound.id}
                style={[
                  styles.option,
                  isSelected && styles.selectedOption,
                  !isLast && styles.optionBorder,
                ]}
                onPress={() => handleSelect(sound.id)}
                scaleTo={0.99}
                accessibilityRole="button"
                accessibilityLabel={sound.label}
                accessibilityState={{ selected: isSelected }}
              >
                <View style={styles.optionLeft}>
                  <View
                    style={[
                      styles.iconBox,
                      isSelected && styles.selectedIconBox,
                    ]}
                  >
                    <Ionicons
                      name={isSelected ? "musical-note" : "musical-note-outline"}
                      size={16}
                      color={isSelected ? COLORS.white : COLORS.textSecondary}
                    />
                  </View>
                  <Text
                    style={[styles.label, isSelected && styles.selectedLabel]}
                  >
                    {sound.label}
                  </Text>
                </View>

                <View
                  style={[
                    styles.radioOuter,
                    isSelected && styles.radioOuterSelected,
                  ]}
                >
                  {isSelected && <View style={styles.radioInner} />}
                </View>
              </PressableScale>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <AppButton title="Done" onPress={onBack} variant="primary" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  list: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: LAYOUT.spacing.m,
    paddingTop: LAYOUT.spacing.m,
    paddingBottom: LAYOUT.spacing.l,
  },
  subtitle: {
    ...TYPOGRAPHY.bodySecondary,
    marginBottom: LAYOUT.spacing.sm,
    marginLeft: 2,
  },
  group: {
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.radius.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  option: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: LAYOUT.spacing.sm,
  },
  optionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.inputBg,
  },
  selectedOption: {
    backgroundColor: COLORS.primaryBg,
  },
  optionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
  selectedIconBox: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  label: {
    ...TYPOGRAPHY.body,
    fontWeight: "500",
  },
  selectedLabel: {
    color: COLORS.primary,
    fontWeight: "600",
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: LAYOUT.radius.pill,
    borderWidth: 1.5,
    borderColor: COLORS.borderDark,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterSelected: {
    borderColor: COLORS.primary,
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: LAYOUT.radius.pill,
    backgroundColor: COLORS.primary,
  },
  footer: {
    flexDirection: "row",
    paddingHorizontal: LAYOUT.spacing.m,
    paddingVertical: LAYOUT.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
});
