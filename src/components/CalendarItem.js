import React, { memo, useState, useMemo, useRef, useEffect } from "react";
import { View, StyleSheet, ActivityIndicator, Animated } from "react-native";
import { Image } from "expo-image";
import { ReactNativeZoomableView } from "@dudigital/react-native-zoomable-view";
import { useScreenDimensions } from "../hooks/useScreenDimensions";
import { COLORS } from "../constants/colors";
import { LAYOUT } from "../constants/layout";

const CalendarItem = memo(
  ({ item, showBack, setIsScrollEnabled, maxWidth, maxHeight }) => {
    const { width } = useScreenDimensions();
    const [loading, setLoading] = useState(true);
    const [aspectRatio, setAspectRatio] = useState(null);

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.985)).current;

    useEffect(() => {
      setLoading(true);
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.985);
    }, [showBack, item, fadeAnim, scaleAnim]);

    const handleLoad = (e) => {
      setLoading(false);
      const { width: imgW, height: imgH } = e.source || {};
      if (imgW && imgH) {
        setAspectRatio(imgW / imgH);
      }
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: LAYOUT.motion.normal,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 200,
          friction: 24,
          useNativeDriver: true,
        }),
      ]).start();
    };

    const containerStyle = useMemo(
      () => ({
        width,
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
      }),
      [width],
    );

    const finalImageDimensions = useMemo(() => {
      if (!aspectRatio) {
        return { width: maxWidth, height: maxHeight };
      }

      const heightAtMaxWidth = maxWidth / aspectRatio;
      if (heightAtMaxWidth <= maxHeight) {
        return { width: maxWidth, height: heightAtMaxWidth };
      }
      return { width: maxHeight * aspectRatio, height: maxHeight };
    }, [maxWidth, maxHeight, aspectRatio]);

    return (
      <View style={containerStyle}>
        <ReactNativeZoomableView
          maxZoom={3}
          minZoom={1}
          zoomStep={0.5}
          initialZoom={1}
          bindToBorders={true}
          style={styles.zoomableView}
          onZoomAfter={(event, gestureState, zoomableViewEventObject) => {
            setIsScrollEnabled(zoomableViewEventObject.zoomLevel <= 1);
          }}
          movementSensibility={1.3}
        >
          <View
            style={[
              styles.cardFrame,
              {
                width: finalImageDimensions.width,
                height: finalImageDimensions.height,
              },
            ]}
          >
            {loading && (
              <View style={styles.loaderOverlay}>
                <ActivityIndicator size="small" color={COLORS.primary} />
              </View>
            )}
            <Animated.View
              style={{
                width: finalImageDimensions.width,
                height: finalImageDimensions.height,
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              }}
            >
              <Image
                source={showBack ? item.backImage : item.frontImage}
                style={styles.image}
                contentFit="contain"
                quality={100}
                cachePolicy="disk"
                onLoad={handleLoad}
                onError={() => {
                  setLoading(false);
                  fadeAnim.setValue(1);
                  scaleAnim.setValue(1);
                }}
              />
            </Animated.View>
          </View>
        </ReactNativeZoomableView>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  zoomableView: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  cardFrame: {
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.radius.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surfaceAlt,
    zIndex: 5,
  },
  image: {
    width: "100%",
    height: "100%",
  },
});

export default CalendarItem;
