import React, { useRef, useCallback } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { useApp } from "../context/AppContext";
import { useScreenDimensions } from "../hooks/useScreenDimensions";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { COLORS } from "../constants/colors";
import { TOPOGRAPHY } from "../constants/typography";
import { LAYOUT } from "../constants/layout";

import CalendarItem from "../components/CalendarItem";
import MonthSelectorModal from "../components/MonthSelectorModal";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import SettingsModal from "../components/SettingsModal";
import RemindersModal from "../components/RemindersModal";
import EmptyState from "../components/ui/EmptyState";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width, height } = useScreenDimensions();
  const flatListRef = useRef(null);

  const {
    // State
    currentMonthIndex,
    isScrollEnabled,
    showBack,
    isMonthSelectorVisible,
    isSettingsVisible,
    isRemindersVisible,
    calendarData,
    calendarStatus,
    systemYear,
    availableYears,
    selectedYear,
    setSelectedYear,

    // Actions
    setCurrentMonthIndex,
    setIsScrollEnabled,
    openMonthSelector,
    closeMonthSelector,
    openSettings,
    closeSettings,
    openReminders,
    closeReminders,
    toggleFlip,
    setMonthIndex,
  } = useApp();

  // Scroll to month when selected from modal (if needed effectively)
  // Note: We handle the scroll in onSelectMonth wrapper below.

  // Calculate dimensions reactively from window size
  const isSmallDevice = width < 375;
  const paddingH = isSmallDevice ? 24 : 16; // 16 is LAYOUT.spacing.m
  const maxWidth = width - paddingH;
  const availableH = height * (isSmallDevice ? 0.7 : 0.8);
  const maxHeight = availableH - (isSmallDevice ? 10 : 20);

  const renderItem = useCallback(
    ({ item }) => (
      <CalendarItem
        item={item}
        showBack={showBack}
        setIsScrollEnabled={setIsScrollEnabled}
        maxWidth={maxWidth}
        maxHeight={maxHeight}
      />
    ),
    [showBack, setIsScrollEnabled, maxWidth, maxHeight],
  );

  const keyExtractor = useCallback((item) => item.id.toString(), []);

  const getItemLayout = useCallback(
    (_, index) => ({
      length: width,
      offset: width * index,
      index,
    }),
    [width],
  );

  const handleScroll = (event) => {
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollPosition / width);
    // Only update if changed to avoid unnecessary re-renders
    if (index !== currentMonthIndex) {
      setCurrentMonthIndex(index);
    }
  };

  const onSelectMonth = (index) => {
    closeMonthSelector();
    if (index >= 0 && index < calendarData.length) {
      if (flatListRef.current) {
        flatListRef.current.scrollToIndex({ index, animated: true });
      }
      setMonthIndex(index);
    }
  };

  const currentItem = calendarData[currentMonthIndex];
  const hasBackImage = currentItem?.backImage?.uri;

  const handleDatePress = () => {
    const today = new Date();
    const todayYear = String(today.getFullYear());
    if (availableYears.includes(todayYear) && todayYear !== selectedYear) {
      setSelectedYear(todayYear, { manual: false });
    }
    if (calendarData.length === 0) return;

    const targetMonthIndex = Math.min(
      today.getMonth(),
      calendarData.length - 1,
    );

    if (flatListRef.current) {
      flatListRef.current.scrollToIndex({
        index: targetMonthIndex,
        animated: true,
      });
    }
    setMonthIndex(targetMonthIndex);
  };

  return (
    <SafeAreaView style={styles.container} edges={["left", "right", "bottom"]}>
      <ExpoStatusBar
        style="dark"
        backgroundColor="transparent"
        translucent={true}
      />

      <Header
        topInset={insets.top}
        monthName={currentItem?.monthName}
        hasBackImage={hasBackImage}
        onPressDate={handleDatePress}
      />

      <View style={styles.contentContainer}>
        {calendarStatus === "previous-year" && selectedYear && (
          <View style={styles.fallbackBanner}>
            <Text style={styles.fallbackBannerText}>
              Showing {selectedYear} calendar — {systemYear} will be updated
              soon.
            </Text>
          </View>
        )}

        {calendarStatus === "unavailable" || calendarData.length === 0 ? (
          <View style={styles.emptyWrapper}>
            <EmptyState text="Calendar will be updated soon">
              The calendar for {systemYear} is not available yet. Please check
              back soon or verify your internet connection.
            </EmptyState>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={calendarData}
            scrollEnabled={isScrollEnabled}
            style={styles.flatList}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: "center",
            }}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={Math.min(
              currentMonthIndex,
              Math.max(calendarData.length - 1, 0),
            )}
            initialNumToRender={3}
            maxToRenderPerBatch={5}
            windowSize={5}
            removeClippedSubviews={true}
            keyExtractor={keyExtractor}
            extraData={showBack}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            getItemLayout={getItemLayout}
            renderItem={renderItem}
          />
        )}
      </View>

      <BottomNav />

      <MonthSelectorModal
        visible={isMonthSelectorVisible}
        onClose={closeMonthSelector}
        data={calendarData}
        currentMonthIndex={currentMonthIndex}
        onSelectMonth={onSelectMonth}
        availableYears={availableYears}
        selectedYear={selectedYear}
        onSelectYear={setSelectedYear}
      />

      <SettingsModal visible={isSettingsVisible} onClose={closeSettings} />

      <RemindersModal visible={isRemindersVisible} onClose={closeReminders} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  contentContainer: {
    flex: 1,
    position: "relative",
  },
  flatList: {
    flex: 1,
  },
  fallbackBanner: {
    backgroundColor: COLORS.primaryBg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.primaryBorder,
    paddingVertical: LAYOUT.spacing.s,
    paddingHorizontal: LAYOUT.spacing.m,
    alignItems: "center",
  },
  fallbackBannerText: {
    ...TOPOGRAPHY.status,
    color: COLORS.primary,
    textAlign: "center",
  },
  emptyWrapper: {
    flex: 1,
    paddingHorizontal: 28,
  },
});
