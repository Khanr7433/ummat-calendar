import React, { memo, useState, useMemo, useRef, useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator, Animated } from "react-native";
import { Image } from "expo-image";
import Pdf from "react-native-pdf";
import { ReactNativeZoomableView } from "@dudigital/react-native-zoomable-view";
import { useScreenDimensions } from "../hooks/useScreenDimensions";
import { COLORS } from "../constants/colors";
import { TYPOGRAPHY } from "../constants/typography";
import { LAYOUT } from "../constants/layout";

const CalendarItem = memo(
  ({ item, showBack, isActive = true, setIsScrollEnabled, maxWidth, maxHeight }) => {
    const { width } = useScreenDimensions();
    const [loading, setLoading] = useState(true);
    const [pdfFailed, setPdfFailed] = useState(false);
    const [imageFailed, setImageFailed] = useState(false);
    const [aspectRatio, setAspectRatio] = useState(null);

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.985)).current;

    const pdfSource = showBack ? item.backPdf : item.frontPdf;
    const imageSource = showBack ? item.backImage : item.frontImage;
    const usePdf = Boolean(pdfSource?.uri) && !pdfFailed;

    const reveal = () => {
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

    useEffect(() => {
      if (usePdf && !isActive) {
        setLoading(true);
        return;
      }
      setLoading(true);
      setPdfFailed(false);
      setImageFailed(false);
      setIsScrollEnabled(true);
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.985);
    }, [showBack, item, isActive, usePdf, fadeAnim, scaleAnim, setIsScrollEnabled]);

    const handleImageLoad = (e) => {
      setLoading(false);
      const { width: imgW, height: imgH } = e.source || {};
      if (imgW && imgH) {
        setAspectRatio(imgW / imgH);
      }
      reveal();
    };

    const handlePdfLoad = () => {
      setLoading(false);
      reveal();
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

    const finalDimensions = useMemo(() => {
      if (!aspectRatio) {
        return { width: maxWidth, height: maxHeight };
      }
      const heightAtMaxWidth = maxWidth / aspectRatio;
      if (heightAtMaxWidth <= maxHeight) {
        return { width: maxWidth, height: heightAtMaxWidth };
      }
      return { width: maxHeight * aspectRatio, height: maxHeight };
    }, [maxWidth, maxHeight, aspectRatio]);

    if (usePdf) {
      // Mount only one live <Pdf> view at a time — libpdfium is not thread-safe
      // across concurrent PdfView instances inside a horizontal FlatList.
      if (!isActive) {
        return (
          <View style={containerStyle}>
            <View
              style={[
                styles.cardFrame,
                styles.loaderOverlayStatic,
                { width: finalDimensions.width, height: finalDimensions.height },
              ]}
            >
              <ActivityIndicator size="small" color={COLORS.primary} />
            </View>
          </View>
        );
      }

      return (
        <View style={containerStyle}>
          <View
            style={[
              styles.cardFrame,
              styles.pdfCardFrame,
              { width: maxWidth, height: maxHeight },
            ]}
          >
            {loading && (
              <View style={styles.loaderOverlay}>
                <ActivityIndicator size="small" color={COLORS.primary} />
              </View>
            )}
            <Animated.View
              style={{
                width: maxWidth,
                height: maxHeight,
                opacity: fadeAnim,
              }}
            >
              <Pdf
                source={{ uri: pdfSource.uri, cache: true }}
                page={1}
                singlePage={false}
                enableDoubleTapZoom={true}
                trustAllCerts={false}
                minScale={1}
                maxScale={4}
                scale={1}
                fitPolicy={0}
                enablePaging={false}
                enableAntialiasing={true}
                spacing={0}
                style={{ width: maxWidth, height: maxHeight, backgroundColor: COLORS.background }}
                onLoadComplete={handlePdfLoad}
                onScaleChanged={(scale) => {
                  setIsScrollEnabled(scale <= 1.05);
                }}
                onError={(error) => {
                  console.warn("PDF load failed:", error);
                  setLoading(false);
                  setPdfFailed(true);
                  if (!imageSource?.uri) {
                    fadeAnim.setValue(1);
                    scaleAnim.setValue(1);
                  }
                }}
              />
            </Animated.View>
          </View>
        </View>
      );
    }

    if (!imageSource?.uri || imageFailed) {
      return (
        <View style={containerStyle}>
          <View
            style={[
              styles.cardFrame,
              styles.errorState,
              { width: finalDimensions.width, height: finalDimensions.height },
            ]}
          >
            <Text style={styles.errorTitle}>Page unavailable</Text>
            <Text style={styles.errorSub}>
              Check your internet connection and try again.
            </Text>
          </View>
        </View>
      );
    }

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
              { width: finalDimensions.width, height: finalDimensions.height },
            ]}
          >
            {loading && (
              <View style={styles.loaderOverlay}>
                <ActivityIndicator size="small" color={COLORS.primary} />
              </View>
            )}
            <Animated.View
              style={{
                width: finalDimensions.width,
                height: finalDimensions.height,
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              }}
            >
              <Image
                source={imageSource}
                style={styles.image}
                contentFit="contain"
                quality={100}
                cachePolicy="disk"
                onLoad={handleImageLoad}
                onError={() => {
                  setLoading(false);
                  setImageFailed(true);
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
  pdfCardFrame: {
    borderWidth: 0,
    backgroundColor: "transparent",
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surfaceAlt,
    zIndex: 5,
  },
  loaderOverlayStatic: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surfaceAlt,
  },
  pdf: {
    flex: 1,
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.surface,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  errorState: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: LAYOUT.spacing.xl,
  },
  errorTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: 4,
  },
  errorSub: {
    ...TYPOGRAPHY.bodySecondary,
    textAlign: "center",
  },
});

export default CalendarItem;
