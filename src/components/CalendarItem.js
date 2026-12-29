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
import AppButton from "./ui/AppButton";
import {
  computeProgressPercent,
  getLocalPdfUri,
  downloadPdfWithProgress,
  unsubscribePdfProgress,
  cancelPdfDownload,
} from "../services/PdfPrefetchService";

const PDF_RATIO_STORAGE_KEY = "@ummat_pdf_aspect_ratio";
export const PDF_STALL_TIMEOUT_MS = 30000;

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
    const [downloadPercent, setDownloadPercent] = useState(null);
    const [failedPdfUri, setFailedPdfUri] = useState(null);
    const [failedImageUri, setFailedImageUri] = useState(null);
    const [aspectRatio, setAspectRatio] = useState(null);
    const [pdfAspectRatio, setPdfAspectRatio] = useState(cachedPdfAspectRatio);
    const [localPdfUri, setLocalPdfUri] = useState(null);
    const [retryToken, setRetryToken] = useState(0);

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.985)).current;
    const stallTimerRef = useRef(null);
    const lastReceivedRef = useRef(-1);

    const pdfFailed = Boolean(activePdfUri) && failedPdfUri === activePdfUri;
    const imageFailed =
      Boolean(activeImageUri) && failedImageUri === activeImageUri;
    const usePdf = Boolean(activePdfUri) && !pdfFailed;

    const clearStallTimer = useCallback(() => {
      if (stallTimerRef.current) {
        clearTimeout(stallTimerRef.current);
        stallTimerRef.current = null;
      }
    }, []);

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

    // Single unified download path for active PDFs:
    // check local disk cache first, otherwise download once via PdfPrefetchService with
    // live byte progress and an activity-based 30s stall timeout.
    useEffect(() => {
      if (!usePdf || !activePdfUri) {
        clearStallTimer();
        setLocalPdfUri(null);
        setDownloadPercent(null);
        return;
      }

      if (!isActive) {
        clearStallTimer();
        setLoading(true);
        setDownloadPercent(null);
        return;
      }

      let cancelled = false;
      setLoading(true);
      setDownloadPercent(null);
      setLocalPdfUri(null);
      setIsScrollEnabled(true);
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.985);
      lastReceivedRef.current = -1;

      const armStallTimer = () => {
        clearStallTimer();
        stallTimerRef.current = setTimeout(() => {
          if (cancelled) return;
          cancelPdfDownload(activePdfUri);
          setLoading(false);
          setDownloadPercent(null);
          setFailedPdfUri(activePdfUri);
          if (!activeImageUri) {
            fadeAnim.setValue(1);
            scaleAnim.setValue(1);
          }
        }, PDF_STALL_TIMEOUT_MS);
      };

      const handleProgress = (event) => {
        if (cancelled) return;
        const received = Number(event?.received);
        if (Number.isFinite(received) && received > lastReceivedRef.current) {
          lastReceivedRef.current = received;
          armStallTimer();
        }
        const pct =
          typeof event?.percent === "number" && Number.isFinite(event.percent)
            ? event.percent
            : null;
        setDownloadPercent((prev) => (prev === pct ? prev : pct));
      };

      (async () => {
        const cachedUri = await getLocalPdfUri(activePdfUri);
        if (cancelled) return;
        if (cachedUri) {
          clearStallTimer();
          setDownloadPercent(null);
          setLocalPdfUri(cachedUri);
          return;
        }

        armStallTimer();
        const resolvedUri = await downloadPdfWithProgress(
          activePdfUri,
          handleProgress,
          { priority: true },
        );
        if (cancelled) return;

        clearStallTimer();
        if (resolvedUri) {
          setLocalPdfUri(resolvedUri);
        } else {
          setLoading(false);
          setDownloadPercent(null);
          setFailedPdfUri(activePdfUri);
          if (!activeImageUri) {
            fadeAnim.setValue(1);
            scaleAnim.setValue(1);
          }
        }
      })();

      return () => {
        cancelled = true;
        clearStallTimer();
        unsubscribePdfProgress(activePdfUri, handleProgress);
      };
    }, [
      activePdfUri,
      activeImageUri,
      usePdf,
      isActive,
      retryToken,
      fadeAnim,
      scaleAnim,
      setIsScrollEnabled,
      clearStallTimer,
    ]);

    const pdfSource = useMemo(() => {
      if (!localPdfUri) return null;
      return { uri: localPdfUri, cache: false };
    }, [localPdfUri]);

    const imageSource = useMemo(
      () => (activeImageUri ? { uri: activeImageUri } : null),
      [activeImageUri],
    );

    // Reset image loading strictly when the image URL changes (never on swipe/isActive)
    useEffect(() => {
      if (usePdf || !activeImageUri) return;
      setLoading(true);
      setDownloadPercent(null);
      setIsScrollEnabled(true);
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.985);
    }, [activeImageUri, usePdf, retryToken, fadeAnim, scaleAnim, setIsScrollEnabled]);

    // Safety net for image fallback loads so a stalled image never spins forever
    useEffect(() => {
      if (usePdf || !loading || !activeImageUri) return;

      const timer = setTimeout(() => {
        setLoading(false);
        setFailedImageUri(activeImageUri);
        fadeAnim.setValue(1);
        scaleAnim.setValue(1);
      }, PDF_STALL_TIMEOUT_MS);

      return () => clearTimeout(timer);
    }, [usePdf, loading, activeImageUri, fadeAnim, scaleAnim]);

    const handleRetry = useCallback(() => {
      if (activePdfUri) {
        cancelPdfDownload(activePdfUri);
      }
      setFailedPdfUri(null);
      setFailedImageUri(null);
      setLocalPdfUri(null);
      setDownloadPercent(null);
      setLoading(true);
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.985);
      setRetryToken((prev) => prev + 1);
    }, [activePdfUri, fadeAnim, scaleAnim]);

    const handleImageProgress = useCallback((e) => {
      const pct = computeProgressPercent(e?.loaded, e?.total);
      if (pct !== null) {
        setDownloadPercent((prev) => (prev === pct ? prev : pct));
      }
    }, []);

    const handleImageLoad = useCallback(
      (e) => {
        setLoading(false);
        setDownloadPercent(null);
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
      setDownloadPercent(null);
    }, []);

    const handleImageError = useCallback(() => {
      setLoading(false);
      setDownloadPercent(null);
      if (activeImageUri) {
        setFailedImageUri(activeImageUri);
      }
    }, [activeImageUri]);

    const handlePdfLoad = useCallback(
      (numberOfPages, filePath, size) => {
        clearStallTimer();
        setLoading(false);
        setDownloadPercent(null);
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
      [clearStallTimer, reveal],
    );

    const handlePdfError = useCallback(
      (error) => {
        console.warn("PDF load failed:", error);
        clearStallTimer();
        setLoading(false);
        setDownloadPercent(null);
        if (activePdfUri) {
          setFailedPdfUri(activePdfUri);
        }
        if (!activeImageUri) {
          fadeAnim.setValue(1);
          scaleAnim.setValue(1);
        }
      },
      [clearStallTimer, activePdfUri, activeImageUri, fadeAnim, scaleAnim],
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
                {
                  width: pdfCardDimensions.width,
                  height: pdfCardDimensions.height,
                },
              ]}
            >
              <ActivityIndicator size="large" color={COLORS.primary} />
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
              <View
                style={[
                  styles.loaderOverlay,
                  {
                    width: pdfCardDimensions.width,
                    height: pdfCardDimensions.height,
                  },
                ]}
                testID="pdf-loader-overlay"
              >
                <ActivityIndicator size="large" color={COLORS.primary} />
                {downloadPercent !== null && (
                  <Text style={styles.percentText} testID="pdf-load-percent">
                    {downloadPercent}%
                  </Text>
                )}
                <Text style={styles.loadingCaption}>Loading page...</Text>
              </View>
            )}
            {pdfSource && (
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
            )}
            <View
              pointerEvents="none"
              style={[
                styles.pdfBorderOverlay,
                {
                  width: pdfCardDimensions.width,
                  height: pdfCardDimensions.height,
                },
              ]}
            />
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
            {(activePdfUri || activeImageUri) && (
              <View style={styles.retryWrapper} testID="retry-page-button">
                <AppButton
                  title="Retry"
                  variant="primary"
                  onPress={handleRetry}
                  style={styles.retryButton}
                />
              </View>
            )}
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
              <View
                style={[
                  styles.loaderOverlay,
                  {
                    width: finalDimensions.width,
                    height: finalDimensions.height,
                  },
                ]}
                testID="image-loader-overlay"
              >
                <ActivityIndicator size="large" color={COLORS.primary} />
                {downloadPercent !== null && (
                  <Text style={styles.percentText} testID="image-load-percent">
                    {downloadPercent}%
                  </Text>
                )}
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
                onProgress={handleImageProgress}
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
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: LAYOUT.radius.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    zIndex: 6,
  },
  loaderOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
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
  percentText: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
    marginTop: 12,
    fontVariant: ["tabular-nums"],
  },
  loadingCaption: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    marginTop: 6,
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
  retryWrapper: {
    marginTop: LAYOUT.spacing.l,
    minWidth: 140,
  },
  retryButton: {
    flex: 0,
    paddingHorizontal: LAYOUT.spacing.xl,
  },
});

export default CalendarItem;
