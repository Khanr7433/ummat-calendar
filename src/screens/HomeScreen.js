import React, { useRef, useCallback, useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useCalendar, useUIModals } from "../context/AppContext";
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
import {
  prefetchNeighbors,
  setActiveDownloadUrl,
} from "../services/PdfPrefetchService";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width, height, isCompact, isTablet } = useScreenDimensions();
  const flatListRef = useRef(null);

  const {
    currentMonthIndex,
    isScrollEnabled,
    showBack,
    calendarData,
    calendarStatus,
    systemYear,
    availableYears,
    selectedYear,
    setSelectedYear,
    setCurrentMonthIndex,
    setIsScrollEnabled,
    setShowBack,
    setMonthIndex,
  } = useCalendar();
  const {
    isMonthSelectorVisible,
    isSettingsVisible,
    isRemindersVisible,
    closeMonthSelector,
    closeSettings,
    closeReminders,
  } = useUIModals();

  const paddingH = isTablet ? 32 : isCompact ? 4 : 8;
  const hasBanner = calendarStatus === "previous-year" && Boolean(selectedYear);
  const [contentSize, setContentSize] = useState(null);

  const handleContentLayout = useCallback((event) => {
    const { width: layoutW, height: layoutH } = event.nativeEvent.layout;
    if (layoutW > 0 && layoutH > 0) {
      setContentSize((prev) =>
        prev &&
        Math.abs(prev.width - layoutW) < 1 &&
        Math.abs(prev.height - layoutH) < 1
          ? prev
          : { width: layoutW, height: layoutH },
      );
    }
  }, []);

  const fallbackMaxH = Math.max(
    height -
      insets.top -
      insets.bottom -
      LAYOUT.heights.header -
      LAYOUT.heights.bottomBar -
      (hasBanner ? 44 : 8),
    240,
  );
  const measuredW = contentSize?.width || width;
  const maxWidth = isTablet
    ? Math.min(measuredW - paddingH, 680)
    : Math.max(measuredW - paddingH, 200);
  const bannerOffset = hasBanner ? 38 : 4;
  const maxHeight = Math.max(
    (contentSize ? contentSize.height - bannerOffset : fallbackMaxH),
    240,
  );

  // Re-align FlatList paging offset whenever window width changes (split-screen / foldable)
  useEffect(() => {
    if (flatListRef.current && calendarData.length > 0) {
      const safeIndex = Math.min(
        Math.max(currentMonthIndex, 0),
        calendarData.length - 1,
      );
      flatListRef.current.scrollToOffset({
        offset: safeIndex * width,
        animated: false,
      });
    }
  }, [width, calendarData.length]);

  // Always start on the Front side when switching calendar years
  useEffect(() => {
    setShowBack(false);
  }, [selectedYear, setShowBack]);

  // Silently warm persistent PDF cache for adjacent months after active PDF settles
  useEffect(() => {
    if (calendarData.length === 0) return;
    const entry = calendarData[currentMonthIndex];
    const activePdfUri = showBack
      ? entry?.backPdf?.uri || null
      : entry?.frontPdf?.uri || null;
    setActiveDownloadUrl(activePdfUri);

    const timer = setTimeout(() => {
      void prefetchNeighbors(calendarData, currentMonthIndex);
    }, 50);

    return () => clearTimeout(timer);
  }, [calendarData, currentMonthIndex, showBack]);

  const renderItem = useCallback(
    ({ item, index }) => (
      <CalendarItem
        item={item}
        showBack={showBack}
        isActive={index === currentMonthIndex}
        setIsScrollEnabled={setIsScrollEnabled}
        maxWidth={maxWidth}
        maxHeight={maxHeight}
      />
    ),
    [showBack, currentMonthIndex, setIsScrollEnabled, maxWidth, maxHeight],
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

  const handleScroll = useCallback(
    (event) => {
      const scrollPosition = event.nativeEvent.contentOffset.x;
      const index = Math.round(scrollPosition / width);
      if (
        index !== currentMonthIndex &&
        index >= 0 &&
        index < calendarData.length
      ) {
        setCurrentMonthIndex(index);
      }
    },
    [width, currentMonthIndex, calendarData.length, setCurrentMonthIndex],
  );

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
  const hasBackImage = Boolean(
    currentItem?.backPdf?.uri || currentItem?.backImage?.uri,
  );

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

      <View style={styles.contentContainer} onLayout={handleContentLayout}>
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
            extraData={`${showBack}-${currentMonthIndex}`}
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
  listContent: {
    flexGrow: 1,
    justifyContent: "center",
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
