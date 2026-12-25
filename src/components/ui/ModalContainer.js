import React from "react";
import { Modal, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../constants/colors";

export default function ModalContainer({ visible, onRequestClose, children }) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onRequestClose}
    >
      <StatusBar style="dark" backgroundColor={COLORS.surface} />
      <SafeAreaView style={styles.container} edges={["top", "left", "right", "bottom"]}>
        {children}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
