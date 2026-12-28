import React, {
  memo,
  useState,
  useMemo,
  useRef,
  useEffect,
  useCallback,
} from "react";
import { View, Text, StyleSheet, ActivityIndicator, Animated } from "react-native";
import { Image } from "expo-image";
import Pdf from "react-native-pdf";
import { ReactNativeZoomableView } from "@dudigital/react-native-zoomable-view";
import { useScreenDimensions } from "../hooks/useScreenDimensions";
import { COLORS } from "../constants/colors";
import { TYPOGRAPHY } from "../constants/typography";
import { LAYOUT } from "../constants/layout";

const CalendarItem = memo(
  ({
    item,
    showBack,
    isActive = true,
    setIsScrollEnabled,
    maxWidth,
    maxHeight,
  }) => {
    const { width } = useScreenDimensions();

    const activePdfUri = showBack
      ? item?.backPdf?.uri || null
      : item?.frontPdf?.uri || null;
    const activeImageUri = showBack
      ? item?.backImage?.uri || null
      : item?.frontImage?.uri || null;

    const [loading, setLoading] = useState(true);
    const [failedPdfUri, setFailedPdfUri] = useState(null);
    const [failedImageUri, setFailedImageUri] = useState(null);
    const [aspectRatio, setAspectRatio] = useState(null);

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.985)).current;

    const pdfFailed = Boolean(activePdfUri) && failedPdfUri === activePdfUri;
    const imageFailed =
      Boolean(activeImageUri) && failedImageUri === activeImageUri;
    const usePdf = Boolean(activePdfUri) && !pdfFailed;

    const pdfSource = useMemo(
      () => (activePdfUri ? { uri: activePdfUri, cache: true } : null),
      [activePdfUri],
    );
    const imageSource = useMemo(
      () => (activeImageUri ? { uri: activeImageUri } : null),
      [activeImageUri],
    );

    const reveal = useCallback(() => {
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
    }, [fadeAnim, scaleAnim]);

    // Reset image loading strictly when the image URL changes (never on swipe/isActive)
    useEffect(() => {
      if (usePdf || !activeImageUri) return;
      setLoading(true);
      setIsScrollEnabled(true);
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.985);
    }, [activeImageUri, usePdf, fadeAnim, scaleAnim, setIsScrollEnabled]);

    // Reset PDF loading when the active PDF URL changes or when this card becomes active
    // (because <Pdf> unmounts while inactive to avoid concurrent libpdfium crashes)
    useEffect(() => {
      if (!usePdf) return;
      if (!isActive) {
        setLoading(true);
        return;
      }
      setLoading(true);
      setIsScrollEnabled(true);
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.985);
    }, [activePdfUri, usePdf, isActive, fadeAnim, scaleAnim, setIsScrollEnabled]);

    // Safety net so a stalled network response never leaves an infinite spinner
    useEffect(() => {
      if (!loading) return;
      if (usePdf && !isActive) return;

      const timer = setTimeout(() => {
        setLoading(false);
        if (usePdf && activePdfUri) {
          setFailedPdfUri(activePdfUri);
        } else if (!usePdf && activeImageUri) {
          setFailedImageUri(activeImageUri);
        }
        fadeAnim.setValue(1);
        scaleAnim.setValue(1);
      }, 25000);

      return () => clearTimeout(timer);
    }, [loading, usePdf, isActive, activePdfUri, activeImageUri, fadeAnim, scaleAnim]);

    const handleImageLoad = useCallback(
      (e) => {
        setLoading(false);
        const { width: imgW, height: imgH } = e.source || {};
        if (imgW && imgH) {
          setAspectRatio(imgW / imgH);
        }
        reveal();
      },
      [reveal],
    );

    const handleImageLoadEnd = useCallback(() => {
      setLoading(false);
      fadeAnim.setValue(1);
      scaleAnim.setValue(1);
    }, [fadeAnim, scaleAnim]);

    const handleImageError = useCallback(() => {
      setLoading(false);
      if (activeImageUri) {
        setFailedImageUri(activeImageUri);
      }
    }, [activeImageUri]);

    const handlePdfLoad = useCallback(() => {
      setLoading(false);
      reveal();
    }, [reveal]);

    const handlePdfError = useCallback(
      (error) => {
        console.warn("PDF load failed:", error);
        setLoading(false);
        if (activePdfUri) {
          setFailedPdfUri(activePdfUri);
        }
        if (!activeImageUri) {
          fadeAnim.setValue(1);
          scaleAnim.setValue(1);
        }
      },
      [activePdfUri, activeImageUri, fadeAnim, scaleAnim],
    );

    const handleScaleChanged = useCallback(
      (scale) => {
        setIsScrollEnabled(scale <= 1.05);
      },
      [setIsScrollEnabled],
    );

    const containerStyle = useMemo(
      () => ({
        width,
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
      }),
      [width],
    );

    const pdfStyle = useMemo(
      () => ({
        width: maxWidth,
        height: maxHeight,
        backgroundColor: COLORS.background,
      }),
      [maxWidth, maxHeight],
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

    if (usePdf && pdfSource) {
      // Mount only one live <Pdf> view at a time — libpdfium is not thread-safe
      // across concurrent PdfView instances inside a horizontal FlatList.
      if (!isActive) {
        return (
          <View style={containerStyle}>
            <View
              style={[
                styles.cardFrame,
                styles.loaderOverlayStatic,
                { width: maxWidth, height: maxHeight },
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
                key={activePdfUri}
                source={pdfSource}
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
                style={pdfStyle}
                onLoadComplete={handlePdfLoad}
                onScaleChanged={handleScaleChanged}
                onError={handlePdfError}
              />
            </Animated.View>
          </View>
        </View>
      );
    }

    if (!imageSource || imageFailed) {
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
                onLoadEnd={handleImageLoadEnd}
                onError={handleImageError}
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
