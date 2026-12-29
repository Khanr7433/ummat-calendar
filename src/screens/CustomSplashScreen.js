import React, { useEffect, useRef } from "react";
import { View, Text, Animated, Easing, StyleSheet } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import Constants from "expo-constants";
import { COLORS } from "../constants/colors";
import { TYPOGRAPHY } from "../constants/typography";
import { LAYOUT } from "../constants/layout";
import { useScreenDimensions } from "../hooks/useScreenDimensions";
import { prefetchPriorityPdfs } from "../services/PdfPrefetchService";

SplashScreen.preventAutoHideAsync({
  fade: true,
  duration: 50,
});

const SPLASH_MIN_MS = 1000;
const SPLASH_MAX_MS = 5000;

export default function CustomSplashScreen({ onFinish }) {
  const { isVeryShort } = useScreenDimensions();
  const logoCardSize = isVeryShort ? 88 : 108;
  const logoImgSize = isVeryShort ? 64 : 78;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const overlayFadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const slideAnim = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    let isCancelled = false;

    async function prepare() {
      try {
        await new Promise((resolve) => setTimeout(resolve, 40));
        await SplashScreen.hideAsync();

        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 380,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            tension: 200,
            friction: 22,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 380,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();

        // Keep at least a 1s brand beat; wait for PDF prefetch up to 5s max
        const minBeat = new Promise((resolve) =>
          setTimeout(resolve, SPLASH_MIN_MS),
        );
        const maxCap = new Promise((resolve) =>
          setTimeout(resolve, SPLASH_MAX_MS),
        );
        await Promise.all([
          minBeat,
          Promise.race([prefetchPriorityPdfs(), maxCap]),
        ]);
      } catch (e) {
        console.warn(e);
      } finally {
        if (!isCancelled) {
          Animated.timing(overlayFadeAnim, {
            toValue: 0,
            duration: 240,
            useNativeDriver: true,
          }).start(() => {
            if (!isCancelled) onFinish();
          });
        }
      }
    }

    prepare();

    return () => {
      isCancelled = true;
    };
  }, [fadeAnim, overlayFadeAnim, scaleAnim, slideAnim, onFinish]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.splashContainer, { opacity: overlayFadeAnim }]}
    >
      <Animated.View
        style={[
          styles.logoCard,
          {
            width: logoCardSize,
            height: logoCardSize,
            marginBottom: isVeryShort ? LAYOUT.spacing.m : LAYOUT.spacing.l,
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Animated.Image
          source={require("../../assets/icon.png")}
          style={{ width: logoImgSize, height: logoImgSize }}
          resizeMode="contain"
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.textBlock,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        <Text style={styles.splashTitle}>Ummat Calendar</Text>
        <View style={styles.divider} />
        <Text style={styles.splashSubtitle}>
          MADRASA BAITUL ULOOM · KONDHWA, PUNE
        </Text>
      </Animated.View>

      <Animated.Text style={[styles.versionText, { opacity: fadeAnim }]}>
        v{Constants.expoConfig?.version ?? "1.0.0"}
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    elevation: 999,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    paddingHorizontal: LAYOUT.spacing.xl,
  },
  logoCard: {
    width: 108,
    height: 108,
    borderRadius: LAYOUT.radius.lg,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: LAYOUT.spacing.l,
  },
  textBlock: {
    alignItems: "center",
  },
  splashTitle: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textPrimary,
    letterSpacing: -0.6,
    marginBottom: 10,
  },
  divider: {
    width: 28,
    height: 2,
    borderRadius: LAYOUT.radius.pill,
    backgroundColor: COLORS.primary,
    marginBottom: 10,
  },
  splashSubtitle: {
    ...TYPOGRAPHY.sectionHeader,
    fontSize: 10,
    letterSpacing: 1.2,
    color: COLORS.textTertiary,
    textAlign: "center",
  },
  versionText: {
    position: "absolute",
    bottom: 32,
    ...TYPOGRAPHY.meta,
    color: COLORS.textTertiary,
  },
});
