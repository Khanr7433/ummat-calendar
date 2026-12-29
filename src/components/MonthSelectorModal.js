import React, { useEffect, useRef, useCallback } from "react";
import {
  Modal,
  View,
  Text,
  FlatList,
  StyleSheet,
  Animated,
  PanResponder,
  TouchableWithoutFeedback,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TYPOGRAPHY } from "../constants/typography";
import { COLORS } from "../constants/colors";
import { LAYOUT } from "../constants/layout";
import { useScreenDimensions } from "../hooks/useScreenDimensions";
import PressableScale from "./ui/PressableScale";

const MonthSelectorModal = ({
  visible,
  onClose,
  data,
  currentMonthIndex,
  onSelectMonth,
  availableYears = [],
  selectedYear,
  onSelectYear,
}) => {
  const { isTablet, sheetMaxWidth } = useScreenDimensions();
  const numColumns = isTablet ? 4 : 3;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(280)).current;

  const onCloseRef = useRef(onClose);
  const isClosingRef = useRef(false);
  onCloseRef.current = onClose;

  const dismissWithAnimation = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(sheetTranslateY, {
        toValue: 480,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      isClosingRef.current = false;
      onCloseRef.current();
    });
  }, [backdropOpacity, sheetTranslateY]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 4,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          sheetTranslateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 40 || gestureState.vy > 0.4) {
          dismissWithAnimation();
        } else {
          Animated.spring(sheetTranslateY, {
            toValue: 0,
            tension: 240,
            friction: 26,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  useEffect(() => {
    if (visible) {
      isClosingRef.current = false;
      backdropOpacity.setValue(0);
      sheetTranslateY.setValue(280);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: LAYOUT.motion.fastDurationMs,
          useNativeDriver: true,
        }),
        Animated.spring(sheetTranslateY, {
          toValue: 0,
          tension: 240,
          friction: 26,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, backdropOpacity, sheetTranslateY]);

  return (
    <Modal
      animationType="none"
      transparent={true}
      visible={visible}
      onRequestClose={dismissWithAnimation}
    >
      <View style={styles.overlay}>
        <Animated.View
          pointerEvents="none"
          style={[styles.backdrop, { opacity: backdropOpacity }]}
        />
        <TouchableWithoutFeedback
          onPress={dismissWithAnimation}
          accessibilityRole="button"
          accessibilityLabel="Close month selector"
        >
          <View style={styles.backdropTouchArea} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.sheet,
            isTablet && {
              maxWidth: sheetMaxWidth,
              alignSelf: "center",
              borderWidth: 1,
            },
            { transform: [{ translateY: sheetTranslateY }] },
          ]}
        >
          <View collapsable={false} {...panResponder.panHandlers}>
            <View style={styles.handle} />
          </View>

          <View style={styles.header}>
            <View
              style={styles.headerDragArea}
              collapsable={false}
              {...panResponder.panHandlers}
            >
              <Text style={styles.title}>Jump to Month</Text>
              <Text style={styles.subtitle}>
                {selectedYear ? `${selectedYear} calendar` : "Select a month"}
              </Text>
            </View>
            <PressableScale
              style={styles.closeButton}
              onPress={dismissWithAnimation}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close month selector"
            >
              <Ionicons name="close" size={18} color={COLORS.textSecondary} />
            </PressableScale>
          </View>

          {availableYears.length > 1 && onSelectYear && (
            <View style={styles.segmentedTrack}>
              {availableYears.map((year) => {
                const isActive = year === selectedYear;
                return (
                  <PressableScale
                    key={year}
                    style={[
                      styles.segmentItem,
                      isActive && styles.segmentItemActive,
                    ]}
                    onPress={() => onSelectYear(year)}
                    accessibilityRole="button"
                    accessibilityLabel={`Year ${year}`}
                    accessibilityState={{ selected: isActive }}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        isActive && styles.segmentTextActive,
                      ]}
                    >
                      {year}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          )}

          <FlatList
            data={data}
            numColumns={numColumns}
            key={`months-${numColumns}col`}
            columnWrapperStyle={styles.columnWrapper}
            contentContainerStyle={styles.listContent}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item, index }) => {
              const isSelected = index === currentMonthIndex;
              return (
                <PressableScale
                  style={[
                    styles.gridItem,
                    isSelected && styles.gridItemSelected,
                  ]}
                  onPress={() => onSelectMonth(index)}
                  accessibilityRole="button"
                  accessibilityLabel={item.monthName}
                  accessibilityState={{ selected: isSelected }}
                >
                  <Text
                    style={[
                      styles.gridItemText,
                      isSelected && styles.gridItemTextSelected,
                    ]}
                    numberOfLines={1}
                  >
                    {item.monthName.slice(0, 3)}
                  </Text>
                </PressableScale>
              );
            }}
            showsVerticalScrollIndicator={false}
          />
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(17, 24, 39, 0.35)",
  },
  backdropTouchArea: {
    flex: 1,
    width: "100%",
  },
  sheet: {
    width: "100%",
    maxHeight: "82%",
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: LAYOUT.radius.lg,
    borderTopRightRadius: LAYOUT.radius.lg,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: LAYOUT.spacing.m,
    paddingTop: 10,
    paddingBottom: LAYOUT.spacing.xl,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: LAYOUT.radius.pill,
    backgroundColor: COLORS.borderDark,
    alignSelf: "center",
    marginBottom: LAYOUT.spacing.sm,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: LAYOUT.spacing.sm,
  },
  headerDragArea: {
    flex: 1,
    paddingVertical: 2,
  },
  title: {
    ...TYPOGRAPHY.h2,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    marginTop: 1,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: LAYOUT.radius.sm,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentedTrack: {
    flexDirection: "row",
    backgroundColor: COLORS.inputBg,
    borderRadius: LAYOUT.radius.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 3,
    gap: 4,
    marginBottom: LAYOUT.spacing.sm,
  },
  segmentItem: {
    flex: 1,
    height: 32,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentItemActive: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentText: {
    ...TYPOGRAPHY.caption,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  segmentTextActive: {
    color: COLORS.primary,
  },
  listContent: {
    paddingTop: 4,
  },
  columnWrapper: {
    gap: 8,
    marginBottom: 8,
  },
  gridItem: {
    flex: 1,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: LAYOUT.radius.md,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  gridItemSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  gridItemText: {
    ...TYPOGRAPHY.cardTitle,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  gridItemTextSelected: {
    color: COLORS.white,
  },
});

export default MonthSelectorModal;
