import React, { useEffect, useState, useRef, forwardRef, useImperativeHandle } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { createAudioPlayer } from "expo-audio";
import { REMINDER_CONFIG } from "../../constants/reminderConfig";
import { COLORS } from "../../constants/colors";
import { TYPOGRAPHY } from "../../constants/typography";
import { LAYOUT } from "../../constants/layout";
import PressableScale from "../ui/PressableScale";

const SOUND_FILES = {
  default: require("../../../assets/sounds/custom_alarm_1.ogg"),
  digital: require("../../../assets/sounds/digital_watch_alarm_long.ogg"),
  mechanical: require("../../../assets/sounds/custom_morning_clock.ogg"),
  bell: require("../../../assets/sounds/custom_classic_alarm.ogg"),
  spaceship: require("../../../assets/sounds/custom_vintage_warning.ogg"),
  melody: require("../../../assets/sounds/custom_hall_alert.ogg"),
  soft_chime: require("../../../assets/sounds/custom_alert_alarm.ogg"),
};

const SoundSelector = forwardRef(({ selectedSoundId, onSelect }, ref) => {
  const playerRef = useRef(null);
  const expandAnim = useRef(new Animated.Value(0)).current;
  const [isExpanded, setIsExpanded] = useState(false);
  const [tempSelectedId, setTempSelectedId] = useState(selectedSoundId);

  const releasePlayer = () => {
    const activePlayer = playerRef.current;
    if (activePlayer) {
      playerRef.current = null;
      try {
        activePlayer.pause();
        activePlayer.remove();
      } catch (err) {
        if (__DEV__) console.log("Error releasing sound", err);
      }
    }
  };

  useEffect(() => {
    setTempSelectedId(selectedSoundId);
  }, [selectedSoundId]);

  useEffect(() => {
    return () => releasePlayer();
  }, []);

  useEffect(() => {
    if (isExpanded) {
      expandAnim.setValue(0);
      Animated.timing(expandAnim, {
        toValue: 1,
        duration: LAYOUT.motion.fastDurationMs,
        useNativeDriver: true,
      }).start();
    }
  }, [isExpanded, expandAnim]);

  useImperativeHandle(ref, () => ({
    stopPreview: async () => {
      releasePlayer();
    },
  }));

  const playSound = (soundId) => {
    try {
      releasePlayer();
      const source = SOUND_FILES[soundId] || SOUND_FILES.default;
      const newPlayer = createAudioPlayer(source);
      playerRef.current = newPlayer;
      newPlayer.play();
    } catch (error) {
      if (__DEV__) console.log("Error playing sound", error);
    }
  };

  const handlePreview = (soundId) => {
    setTempSelectedId(soundId);
    playSound(soundId);
  };

  const handleApply = () => {
    releasePlayer();
    onSelect(tempSelectedId);
    setIsExpanded(false);
  };

  const selectedSound =
    REMINDER_CONFIG.SOUNDS.find((s) => s.id === selectedSoundId) ||
    REMINDER_CONFIG.SOUNDS[0];

  return (
    <View style={styles.container}>
      <PressableScale
        style={styles.header}
        onPress={() => setIsExpanded(!isExpanded)}
        accessibilityRole="button"
        accessibilityLabel={`Alarm sound, currently ${selectedSound.label}`}
      >
        <View style={styles.headerContent}>
          <View style={styles.iconContainer}>
            <Ionicons name="musical-note" size={16} color={COLORS.primary} />
          </View>
          <Text style={styles.headerLabel}>{selectedSound.label}</Text>
        </View>
        <Ionicons
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={16}
          color={COLORS.textSecondary}
        />
      </PressableScale>

      {isExpanded && (
        <Animated.View
          style={[
            styles.dropdownContainer,
            {
              opacity: expandAnim,
              transform: [
                {
                  translateY: expandAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-6, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <ScrollView style={styles.dropdownList} nestedScrollEnabled={true}>
            {REMINDER_CONFIG.SOUNDS.map((soundItem, index) => {
              const isSelected = tempSelectedId === soundItem.id;
              const isLast = index === REMINDER_CONFIG.SOUNDS.length - 1;
              return (
                <TouchableOpacity
                  key={soundItem.id}
                  style={[
                    styles.option,
                    isSelected && styles.selectedOption,
                    !isLast && styles.optionBorder,
                  ]}
                  onPress={() => handlePreview(soundItem.id)}
                  activeOpacity={0.7}
                  accessibilityRole="radio"
                  accessibilityLabel={soundItem.label}
                  accessibilityState={{ selected: isSelected }}
                >
                  <View
                    style={[
                      styles.radioOuter,
                      isSelected && styles.radioOuterSelected,
                    ]}
                  >
                    {isSelected && <View style={styles.radioInner} />}
                  </View>
                  <Text
                    style={[
                      styles.optionLabel,
                      isSelected && styles.selectedOptionLabel,
                    ]}
                  >
                    {soundItem.label}
                  </Text>
                  {isSelected && (
                    <Ionicons
                      name="volume-medium-outline"
                      size={16}
                      color={COLORS.primary}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <PressableScale
            style={styles.applyButton}
            onPress={handleApply}
            accessibilityRole="button"
            accessibilityLabel="Apply selected sound"
          >
            <Text style={styles.applyButtonText}>Apply Sound</Text>
          </PressableScale>
        </Animated.View>
      )}
    </View>
  );
});

export default SoundSelector;

const styles = StyleSheet.create({
  container: {
    marginBottom: LAYOUT.spacing.s,
  },
  header: {
    minHeight: 46,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: LAYOUT.radius.md,
    paddingHorizontal: LAYOUT.spacing.sm,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: LAYOUT.radius.sm,
    backgroundColor: COLORS.primaryBg,
    alignItems: "center",
    justifyContent: "center",
  },
  headerLabel: {
    ...TYPOGRAPHY.cardTitle,
    fontSize: 13,
  },
  dropdownContainer: {
    marginTop: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: LAYOUT.radius.md,
    overflow: "hidden",
  },
  dropdownList: {
    maxHeight: 220,
  },
  option: {
    minHeight: 40,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: LAYOUT.spacing.sm,
    gap: 10,
  },
  optionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.inputBg,
  },
  selectedOption: {
    backgroundColor: COLORS.primaryBg,
  },
  radioOuter: {
    width: 16,
    height: 16,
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
    width: 8,
    height: 8,
    borderRadius: LAYOUT.radius.pill,
    backgroundColor: COLORS.primary,
  },
  optionLabel: {
    ...TYPOGRAPHY.body,
    fontSize: 13,
    flex: 1,
  },
  selectedOptionLabel: {
    fontWeight: "600",
    color: COLORS.primary,
  },
  applyButton: {
    height: 40,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  applyButtonText: {
    ...TYPOGRAPHY.button,
    fontSize: 13,
    color: COLORS.white,
  },
});
