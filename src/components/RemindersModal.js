import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  Alert,
  BackHandler,
  StyleSheet,
  Animated,
} from "react-native";
import { ReminderService } from "../services/ReminderService";
import { sortReminders } from "../utils/reminderUtils";
import { COLORS } from "../constants/colors";
import { TYPOGRAPHY } from "../constants/typography";
import { LAYOUT } from "../constants/layout";
import { useScreenDimensions } from "../hooks/useScreenDimensions";

import ModalContainer from "./ui/ModalContainer";
import ModalHeader from "./ui/ModalHeader";
import EmptyState from "./ui/EmptyState";
import ReminderItem from "./reminders/ReminderItem";
import ReminderForm from "./reminders/ReminderForm";

export default function RemindersModal({ visible, onClose }) {
  const { isTablet, contentMaxWidth } = useScreenDimensions();
  const [reminders, setReminders] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);

  const hasUnsavedChangesRef = useRef(false);
  const contentFade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      loadReminders();
    }
  }, [visible]);

  useEffect(() => {
    contentFade.setValue(0);
    Animated.timing(contentFade, {
      toValue: 1,
      duration: LAYOUT.motion.fast,
      useNativeDriver: true,
    }).start();
  }, [showAddForm, contentFade]);

  useEffect(() => {
    const backAction = () => {
      if (visible) {
        if (showAddForm) {
          handleCloseForm();
          return true;
        }
        onClose();
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction,
    );

    return () => backHandler.remove();
  }, [visible, showAddForm]);

  const loadReminders = async () => {
    const data = await ReminderService.getReminders();
    setReminders(sortReminders(data));
  };

  const handleEditPress = (reminder) => {
    setEditingReminder(reminder);
    setShowAddForm(true);
  };

  const handleCloseForm = () => {
    if (hasUnsavedChangesRef.current) {
      Alert.alert(
        "Unsaved Changes",
        "You have unsaved changes. Are you sure you want to discard them?",
        [
          { text: "Keep Editing", style: "cancel" },
          {
            text: "Discard",
            style: "destructive",
            onPress: resetForm,
          },
        ],
      );
    } else {
      resetForm();
    }
  };

  const resetForm = () => {
    setEditingReminder(null);
    setShowAddForm(false);
    hasUnsavedChangesRef.current = false;
  };

  const handleSaveReminder = async (formData) => {
    try {
      if (editingReminder) {
        await ReminderService.updateReminder({
          ...formData,
          id: editingReminder.id,
        });
      } else {
        await ReminderService.addReminder(formData);
      }

      resetForm();
      loadReminders();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to save reminder");
    }
  };

  const handleDeleteReminder = async (id) => {
    Alert.alert(
      "Delete Reminder",
      "Are you sure you want to delete this reminder?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await ReminderService.deleteReminder(id);
            loadReminders();
          },
        },
      ],
    );
  };

  const renderItem = ({ item }) => (
    <ReminderItem
      item={item}
      onEdit={handleEditPress}
      onDelete={handleDeleteReminder}
    />
  );

  const headerActionLeft = showAddForm ? handleCloseForm : onClose;
  const headerIconRight = !showAddForm ? "add" : null;

  return (
    <ModalContainer
      visible={visible}
      onRequestClose={showAddForm ? handleCloseForm : onClose}
    >
      <ModalHeader
        title={
          showAddForm
            ? editingReminder
              ? "Edit Reminder"
              : "New Reminder"
            : "Reminders"
        }
        leftIcon="arrow-back"
        onLeftPress={headerActionLeft}
        rightIcon={headerIconRight}
        onRightPress={() => setShowAddForm(true)}
      />

      <Animated.View
        style={[
          styles.contentContainer,
          isTablet && { maxWidth: contentMaxWidth, alignSelf: "center", width: "100%" },
          { opacity: contentFade },
        ]}
      >
        {!showAddForm ? (
          reminders.length === 0 ? (
            <EmptyState
              icon="notifications-outline"
              text="No reminders yet"
            >
              Tap <Text style={styles.plusSymbol}>+</Text> in the top corner to
              schedule one.
            </EmptyState>
          ) : (
            <FlatList
              data={reminders}
              renderItem={renderItem}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              ListHeaderComponent={
                <Text style={styles.listCount}>
                  {reminders.length}{" "}
                  {reminders.length === 1 ? "REMINDER" : "REMINDERS"}
                </Text>
              }
            />
          )
        ) : (
          <ReminderForm
            initialData={editingReminder}
            onSave={handleSaveReminder}
            onCancel={handleCloseForm}
            hasUnsavedChangesRef={hasUnsavedChangesRef}
          />
        )}
      </Animated.View>
    </ModalContainer>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    flex: 1,
    paddingHorizontal: LAYOUT.spacing.m,
  },
  listContent: {
    paddingTop: LAYOUT.spacing.sm,
    paddingBottom: 48,
  },
  listCount: {
    ...TYPOGRAPHY.sectionHeader,
    marginBottom: LAYOUT.spacing.s,
    marginLeft: 2,
  },
  plusSymbol: {
    fontWeight: "700",
    color: COLORS.primary,
  },
});
