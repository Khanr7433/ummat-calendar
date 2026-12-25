import React, { useState } from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { TYPOGRAPHY } from "../../constants/typography";
import { COLORS } from "../../constants/colors";
import { LAYOUT } from "../../constants/layout";

export default function AppInput({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  style,
  containerStyle,
  onFocus,
  onBlur,
  ...props
}) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={[
          styles.input,
          multiline && styles.textArea,
          isFocused && styles.inputFocused,
          style,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textTertiary}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        onFocus={(e) => {
          setIsFocused(true);
          if (onFocus) onFocus(e);
        }}
        onBlur={(e) => {
          setIsFocused(false);
          if (onBlur) onBlur(e);
        }}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: LAYOUT.spacing.sm,
  },
  label: {
    ...TYPOGRAPHY.label,
    marginBottom: 4,
  },
  input: {
    ...TYPOGRAPHY.input,
    minHeight: LAYOUT.heights.input,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: LAYOUT.radius.sm,
    paddingHorizontal: LAYOUT.spacing.sm,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    color: COLORS.textPrimary,
  },
  inputFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  textArea: {
    minHeight: 84,
    paddingTop: 10,
  },
});
