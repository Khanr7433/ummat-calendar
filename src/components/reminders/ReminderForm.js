import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Alert,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { TYPOGRAPHY } from "../../constants/typography";
import { COLORS } from "../../constants/colors";
import { LAYOUT } from "../../constants/layout";
import AppButton from "../ui/AppButton";
import AppInput from "../ui/AppInput";
import DateTimeSection from "./DateTimeSection";
import AlertsSection from "./AlertsSection";
import SnoozeSection from "./SnoozeSection";
import SoundSelector from "./SoundSelector";

import { useReminderForm } from "../../hooks/useReminderForm";

export default function ReminderForm({
  initialData,
  onSave,
  onCancel,
  hasUnsavedChangesRef,
}) {
  const { state, actions } = useReminderForm(initialData, hasUnsavedChangesRef);

  const {
    title,
    description,
    date,
    snoozeMinutes,
    selectedAlerts,
    customDays,
    soundId,
  } = state;

  const {
    setTitle,
    setDescription,
    setDate,
    setSnoozeMinutes,
    setSoundId,
    handleToggleAlert,
    handleCustomDaysChange,
    getFormData,
  } = actions;

  const [showPicker, setShowPicker] = useState(false);
  const [mode, setMode] = useState("date");
  const [titleError, setTitleError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const soundSelectorRef = React.useRef(null);
  const minPickerDate = useMemo(
    () => (initialData ? undefined : new Date()),
    [initialData],
  );

  const handleInteraction = () => {
    if (soundSelectorRef.current) {
      soundSelectorRef.current.stopPreview();
    }
  };

  const handleSave = async () => {
    if (isSaving) return;
    if (!title.trim()) {
      setTitleError("Please enter a title");
      return;
    }
    setTitleError("");
    setIsSaving(true);
    try {
      await onSave(getFormData());
    } finally {
      setIsSaving(false);
    }
  };

  const onChangeDate = (event, selectedDate) => {
    setShowPicker(Platform.OS === "ios");
    if (event?.type === "dismissed") {
      return;
    }
    if (selectedDate) {
      setDate(selectedDate);
    }
    handleInteraction();
  };

  const showMode = (currentMode) => {
    handleInteraction();
    setShowPicker(true);
    setMode(currentMode);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.formContainer}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={handleInteraction}
        nestedScrollEnabled={true}
      >
        <View style={styles.sectionCard}>
          <AppInput
            label="Title"
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (titleError && text.trim()) setTitleError("");
            }}
            placeholder="e.g. Read Surah Yaseen"
            onFocus={handleInteraction}
          />
          {titleError ? (
            <Text style={styles.inlineError}>{titleError}</Text>
          ) : null}

          <AppInput
            label="Notes (optional)"
            value={description}
            onChangeText={setDescription}
            placeholder="Add details..."
            multiline
            onFocus={handleInteraction}
            containerStyle={{ marginBottom: 0 }}
          />
        </View>

        <Text style={styles.sectionHeader}>SCHEDULE</Text>
        <DateTimeSection
          date={date}
          onDatePress={() => showMode("date")}
          onTimePress={() => showMode("time")}
        />

        {showPicker && (
          <DateTimePicker
            testID="dateTimePicker"
            value={date}
            mode={mode}
            is24Hour={false}
            display="default"
            themeVariant="light"
            onChange={onChangeDate}
            minimumDate={minPickerDate}
          />
        )}

        <Text style={styles.sectionHeader}>ALERTS</Text>
        <View style={styles.sectionCard}>
          <AlertsSection
            selectedAlerts={selectedAlerts}
            onToggleAlert={(id) => {
              handleInteraction();
              handleToggleAlert(id);
            }}
            customDays={customDays}
            onCustomDaysChange={handleCustomDaysChange}
          />
        </View>

        <Text style={styles.sectionHeader}>SNOOZE</Text>
        <SnoozeSection
          snoozeMinutes={snoozeMinutes}
          onSelect={(val) => {
            setSnoozeMinutes(val);
            handleInteraction();
          }}
        />

        <Text style={styles.sectionHeader}>ALARM SOUND</Text>
        <SoundSelector
          ref={soundSelectorRef}
          selectedSoundId={soundId}
          onSelect={setSoundId}
        />
      </ScrollView>

      <View style={styles.formActions}>
        <AppButton title="Cancel" onPress={onCancel} variant="secondary" disabled={isSaving} />
        <View style={{ width: LAYOUT.spacing.s }} />
        <AppButton
          title={
            isSaving
              ? "Saving..."
              : initialData
                ? "Save Changes"
                : "Set Reminder"
          }
          onPress={handleSave}
          variant="primary"
          disabled={isSaving}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  formContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: LAYOUT.spacing.sm,
    paddingBottom: LAYOUT.spacing.l,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.radius.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: LAYOUT.spacing.sm,
  },
  sectionHeader: {
    ...TYPOGRAPHY.sectionHeader,
    marginTop: LAYOUT.spacing.m,
    marginBottom: 6,
    marginLeft: 2,
  },
  inlineError: {
    ...TYPOGRAPHY.caption,
    color: COLORS.danger,
    marginTop: -6,
    marginBottom: 8,
    marginLeft: 2,
  },
  formActions: {
    flexDirection: "row",
    paddingVertical: LAYOUT.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
});
