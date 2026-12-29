import React, { useState, useRef, useEffect } from "react";
import { Animated, StyleSheet } from "react-native";
import AboutView from "./AboutView";
import PrivacyView from "./PrivacyView";
import MenuView from "./MenuView";
import { LAYOUT } from "../constants/layout";

import ModalContainer from "./ui/ModalContainer";
import ModalHeader from "./ui/ModalHeader";

export default function SettingsModal({ visible, onClose }) {
  const [currentView, setCurrentView] = useState("menu");
  const resetTimerRef = useRef(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(8);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: LAYOUT.motion.fastDurationMs,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: LAYOUT.motion.normalDurationMs,
        useNativeDriver: true,
      }),
    ]).start();
  }, [currentView, fadeAnim, slideAnim]);

  const resetState = () => setCurrentView("menu");

  const scheduleReset = () => {
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = setTimeout(resetState, 200);
  };

  const handleRequestClose = () => {
    if (currentView !== "menu") {
      setCurrentView("menu");
    } else {
      onClose();
      scheduleReset();
    }
  };

  const handleCloseButton = () => {
    onClose();
    scheduleReset();
  };

  const isMenu = currentView === "menu";
  const headerTitle =
    currentView === "menu"
      ? "Settings"
      : currentView === "about"
        ? "About"
        : "Privacy Policy";

  const renderContent = () => {
    switch (currentView) {
      case "about":
        return <AboutView />;
      case "privacy":
        return <PrivacyView />;
      default:
        return (
          <MenuView
            onAboutPress={() => setCurrentView("about")}
            onPrivacyPress={() => setCurrentView("privacy")}
          />
        );
    }
  };

  const handleLeftPress = isMenu
    ? handleCloseButton
    : () => setCurrentView("menu");

  return (
    <ModalContainer visible={visible} onRequestClose={handleRequestClose}>
      <ModalHeader
        title={headerTitle}
        leftIcon="arrow-back"
        onLeftPress={handleLeftPress}
      />
      <Animated.View
        style={[
          styles.contentContainer,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        {renderContent()}
      </Animated.View>
    </ModalContainer>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    flex: 1,
  },
});
