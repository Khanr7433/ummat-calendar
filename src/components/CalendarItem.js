import React, {
  memo,
  useState,
  useMemo,
  useRef,
  useEffect,
  useCallback,
} from "react";
import { View, Text, StyleSheet, ActivityIndicator, Animated } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import Pdf from "react-native-pdf";
import { ReactNativeZoomableView } from "@dudigital/react-native-zoomable-view";
import { useScreenDimensions } from "../hooks/useScreenDimensions";
import { COLORS } from "../constants/colors";
import { TYPOGRAPHY } from "../constants/typography";
import { LAYOUT } from "../constants/layout";
import {
  getLocalPdfUri,
  prefetchSinglePdf,
} from "../services/PdfPrefetchService";

const PDF_RATIO_STORAGE_KEY = "@ummat_pdf_aspect_ratio";

// Shared across CalendarItem instances so all PDF pages hug the exact card ratio immediately
let cachedPdfAspectRatio = null;

AsyncStorage.getItem(PDF_RATIO_STORAGE_KEY)
  .then((raw) => {
    const parsed = raw ? Number.parseFloat(raw) : NaN;
    if (Number.isFinite(parsed) && parsed > 0) {
      cachedPdfAspectRatio = parsed;
    }
  })
  .catch(() => {});

const fitToBounds = (maxWidth, maxHeight, ratio) => {
  if (!ratio) {
    return { width: maxWidth, height: maxHeight };
  }
  const heightAtMaxWidth = maxWidth / ratio;
  if (heightAtMaxWidth <= maxHeight) {
    return { width: maxWidth, height: heightAtMaxWidth };
  }
  return { width: maxHeight * ratio, height: maxHeight };
};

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
    const [pdfAspectRatio, setPdfAspectRatio] = useState(cachedPdfAspectRatio);
    const [localPdfUri, setLocalPdfUri] = useState(null);

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.985)).current;

    const pdfFailed = Boolean(activePdfUri) && failedPdfUri === activePdfUri;
    const imageFailed =
      Boolean(activeImageUri) && failedImageUri === activeImageUri;
    const usePdf = Boolean(activePdfUri) && !pdfFailed;

    // Resolve persistent local file:// copy when available for instant zero-network loads
    useEffect(() => {
      let cancelled = false;
      if (!activePdfUri) {
        setLocalPdfUri(null);
        return;
      }

      getLocalPdfUri(activePdfUri).then((cachedUri) => {
        if (cancelled) return;
        if (cachedUri) {
          setLocalPdfUri(cachedUri);
        } else {
          setLocalPdfUri(null);
          void prefetchSinglePdf(activePdfUri);
        }
      });

      return () => {
        cancelled = true;
      };
    }, [activePdfUri]);

    const pdfSource = useMemo(() => {
      if (!activePdfUri) return null;
      if (localPdfUri) {
        return { uri: localPdfUri, cache: false };
      }
      return { uri: activePdfUri, cache: true };
    }, [activePdfUri, localPdfUri]);
    const imageSource = useMemo(
      () => (activeImageUri ? { uri: activeImageUri } : null),
      [activeImageUri],
    );

    const reveal = useCallback(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: LAYOUT.motion.normalDurationMs,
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
    }, []);

    const handleImageError = useCallback(() => {
      setLoading(false);
      if (activeImageUri) {
        setFailedImageUri(activeImageUri);
      }
    }, [activeImageUri]);

    const handlePdfLoad = useCallback(
      (numberOfPages, filePath, size) => {
        setLoading(false);
        if (size?.width && size?.height) {
          const ratio = size.width / size.height;
          if (Number.isFinite(ratio) && ratio > 0) {
            if (!cachedPdfAspectRatio || Math.abs(cachedPdfAspectRatio - ratio) >= 0.005) {
              void AsyncStorage.setItem(PDF_RATIO_STORAGE_KEY, String(ratio)).catch(() => {});
            }
            cachedPdfAspectRatio = ratio;
            setPdfAspectRatio((prev) =>
              prev && Math.abs(prev - ratio) < 0.005 ? prev : ratio,
            );
          }
        }
        reveal();
      },
      [reveal],
    );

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

    const pdfCardDimensions = useMemo(
      () => fitToBounds(maxWidth, maxHeight, pdfAspectRatio || cachedPdfAspectRatio),
      [maxWidth, maxHeight, pdfAspectRatio],
    );

    const pdfInnerWidth = Math.max(pdfCardDimensions.width - 2, 1);
    const pdfInnerHeight = Math.max(pdfCardDimensions.height - 2, 1);

    const pdfStyle = useMemo(
      () => ({
        width: pdfInnerWidth,
        height: pdfInnerHeight,
        backgroundColor: COLORS.surface,
        borderRadius: LAYOUT.radius.sm,
      }),
      [pdfInnerWidth, pdfInnerHeight],
    );

    const finalDimensions = useMemo(
      () => fitToBounds(maxWidth, maxHeight, aspectRatio),
      [maxWidth, maxHeight, aspectRatio],
    );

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
                {
                  width: pdfCardDimensions.width,
                  height: pdfCardDimensions.height,
                },
              ]}
            >
              <ActivityIndicator size="small" color={COLORS.primary} />
            </View>
          </View>
        );
      }

      const pdfKey = `${activePdfUri}-${Math.round(pdfCardDimensions.width)}x${Math.round(pdfCardDimensions.height)}`;

      return (
        <View style={containerStyle}>
          <View
            key={pdfKey}
            collapsable={false}
            style={[
              styles.cardFrame,
              {
                width: pdfCardDimensions.width,
                height: pdfCardDimensions.height,
              },
            ]}
          >
            {loading && (
              <View style={styles.loaderOverlay}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={styles.loadingCaption}>Loading page...</Text>
              </View>
            )}
            <Animated.View
              style={{
                width: pdfInnerWidth,
                height: pdfInnerHeight,
                opacity: fadeAnim,
                borderRadius: LAYOUT.radius.sm,
                overflow: "hidden",
              }}
            >
              <Pdf
                source={pdfSource}
                page={1}
                singlePage={false}
                enableDoubleTapZoom={true}
                trustAllCerts={false}
                minScale={1}
                maxScale={4}
                scale={1}
                fitPolicy={2}
                enablePaging={false}
                enableAntialiasing={true}
                enableAnnotationRendering={false}
                spacing={0}
                style={pdfStyle}
                onLoadComplete={handlePdfLoad}
                onScaleChanged={handleScaleChanged}
                onError={handlePdfError}
              />
            </Animated.View>
            <View pointerEvents="none" style={styles.pdfBorderOverlay} />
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
                <Text style={styles.loadingCaption}>Loading page...</Text>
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
  pdfBorderOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: LAYOUT.radius.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    zIndex: 6,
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
  loadingCaption: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    marginTop: 8,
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
