import React, { useRef, useCallback } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../context/AppContext";
import { useScreenDimensions } from "../hooks/useScreenDimensions";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { COLORS } from "../constants/colors";
import { TYPOGRAPHY } from "../constants/typography";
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
    setCurrentMonthIndex,
    setIsScrollEnabled,
    closeMonthSelector,
    closeSettings,
    closeReminders,
    setMonthIndex,
  } = useApp();

  const isSmallDevice = width < 375;
  const paddingH = isSmallDevice ? 16 : 20;
  const maxWidth = width - paddingH;
  const hasBanner = calendarStatus === "previous-year" && Boolean(selectedYear);
  const availableH =
    height - insets.top - insets.bottom - LAYOUT.heights.header - LAYOUT.heights.bottomBar - (hasBanner ? 66 : 36);
  const maxHeight = Math.max(availableH, 240);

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
    if (index !== currentMonthIndex && index >= 0 && index < calendarData.length) {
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
        {hasBanner && (
          <View style={styles.fallbackBanner}>
            <Ionicons
              name="information-circle-outline"
              size={14}
              color={COLORS.primary}
            />
            <Text style={styles.fallbackBannerText}>
              Showing {selectedYear} · {systemYear} will be updated soon
            </Text>
          </View>
        )}

        {calendarStatus === "unavailable" || calendarData.length === 0 ? (
          <View style={styles.emptyWrapper}>
            <EmptyState
              icon="calendar-outline"
              text="Calendar will be updated soon"
            >
              The calendar for {systemYear} is not available yet. Please check
              back soon or verify your internet connection.
            </EmptyState>
          </View>
        ) : (
          <>
            <FlatList
              ref={flatListRef}
              data={calendarData}
              scrollEnabled={isScrollEnabled}
              style={styles.flatList}
              contentContainerStyle={styles.listContent}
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

            <View style={styles.indicatorRow} pointerEvents="none">
              {calendarData.map((item, idx) => {
                const isActive = idx === currentMonthIndex;
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.indicatorDot,
                      isActive && styles.indicatorDotActive,
                    ]}
                  />
                );
              })}
            </View>
          </>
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
  listContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  indicatorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 10,
  },
  indicatorDot: {
    width: 5,
    height: 5,
    borderRadius: LAYOUT.radius.pill,
    backgroundColor: COLORS.borderDark,
  },
  indicatorDotActive: {
    width: 18,
    backgroundColor: COLORS.primary,
  },
  fallbackBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.primaryBg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.primaryBorder,
    paddingVertical: 6,
    paddingHorizontal: LAYOUT.spacing.m,
  },
  fallbackBannerText: {
    ...TYPOGRAPHY.meta,
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.primary,
  },
  emptyWrapper: {
    flex: 1,
    paddingHorizontal: LAYOUT.spacing.xl,
  },
});
