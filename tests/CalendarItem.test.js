import React from "react";
import { Text } from "react-native";
import { act, create } from "react-test-renderer";

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.mock("expo-image", () => ({
  Image: () => null,
}));

jest.mock("react-native-pdf", () => {
  const React = require("react");
  return {
    __esModule: true,
    default: (props) => React.createElement("MockPdf", props),
  };
});

jest.mock("@dudigital/react-native-zoomable-view", () => ({
  ReactNativeZoomableView: ({ children }) => children,
}));

jest.mock("../src/hooks/useScreenDimensions", () => ({
  useScreenDimensions: () => ({ width: 400, height: 800 }),
}));

jest.mock("../src/components/ui/AppButton", () => {
  const React = require("react");
  return {
    __esModule: true,
    default: (props) => React.createElement("MockAppButton", props),
  };
});

const mockGetLocalPdfUri = jest.fn();
const mockDownloadPdfWithProgress = jest.fn();
const mockUnsubscribePdfProgress = jest.fn();
const mockCancelPdfDownload = jest.fn();

jest.mock("../src/services/PdfPrefetchService", () => ({
  computeProgressPercent: (received, total) => {
    const rec = Number(received);
    const tot = Number(total);
    if (!Number.isFinite(rec) || !Number.isFinite(tot) || tot <= 0 || rec < 0) {
      return null;
    }
    return Math.min(100, Math.max(0, Math.round((rec / tot) * 100)));
  },
  getLocalPdfUri: (...args) => mockGetLocalPdfUri(...args),
  downloadPdfWithProgress: (...args) => mockDownloadPdfWithProgress(...args),
  unsubscribePdfProgress: (...args) => mockUnsubscribePdfProgress(...args),
  cancelPdfDownload: (...args) => mockCancelPdfDownload(...args),
}));

import CalendarItem, { PDF_STALL_TIMEOUT_MS } from "../src/components/CalendarItem";

const flush = async (ticks = 6) => {
  for (let i = 0; i < ticks; i += 1) {
    await Promise.resolve();
  }
};

describe("CalendarItem PDF progress, stall timeout, and retry", () => {
  let renderer;
  let setIsScrollEnabled;
  const pdfItem = {
    id: 1,
    monthName: "January",
    frontPdf: { uri: "https://example.com/2027-01.pdf" },
  };

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    setIsScrollEnabled = jest.fn();
    mockGetLocalPdfUri.mockResolvedValue(null);
  });

  afterEach(() => {
    act(() => renderer?.unmount());
    renderer = undefined;
    jest.useRealTimers();
  });

  test("shows percentage while downloading and mounts Pdf only with local file:// URI", async () => {
    let progressCb;
    let resolveDownload;
    mockDownloadPdfWithProgress.mockImplementation((_uri, onProgress) => {
      progressCb = onProgress;
      return new Promise((resolve) => {
        resolveDownload = resolve;
      });
    });

    await act(async () => {
      renderer = create(
        React.createElement(CalendarItem, {
          item: pdfItem,
          showBack: false,
          isActive: true,
          setIsScrollEnabled,
          maxWidth: 380,
          maxHeight: 600,
        }),
      );
      await flush();
    });

    // No duplicate remote <Pdf> mounted while downloading
    expect(renderer.root.findAllByType("MockPdf")).toHaveLength(0);

    act(() => {
      progressCb({ received: 42, total: 100, percent: 42 });
    });

    const percentNode = renderer.root.findByProps({ testID: "pdf-load-percent" });
    expect(percentNode.props.children).toEqual([42, "%"]);

    // Missing Content-Length hides percentage cleanly without NaN%
    act(() => {
      progressCb({ received: 60, total: 0, percent: null });
    });
    expect(
      renderer.root.findAllByProps({ testID: "pdf-load-percent" }),
    ).toHaveLength(0);

    // Finish download -> mounts <Pdf> with local file:// URI
    await act(async () => {
      resolveDownload("file:///mock/docs/pdf_cache/abc.pdf");
      await flush();
    });

    const pdfNodes = renderer.root.findAllByType("MockPdf");
    expect(pdfNodes).toHaveLength(1);
    expect(pdfNodes[0].props.source).toEqual({
      uri: "file:///mock/docs/pdf_cache/abc.pdf",
      cache: false,
    });
  });

  test("resets stall timer on byte progress, fails after 30s stall, and retries cleanly", async () => {
    let progressCb;
    let resolveDownload;
    mockDownloadPdfWithProgress.mockImplementation((_uri, onProgress) => {
      progressCb = onProgress;
      return new Promise((resolve) => {
        resolveDownload = resolve;
      });
    });

    await act(async () => {
      renderer = create(
        React.createElement(CalendarItem, {
          item: pdfItem,
          showBack: false,
          isActive: true,
          setIsScrollEnabled,
          maxWidth: 380,
          maxHeight: 600,
        }),
      );
      await flush();
    });

    // Slow connection advancing bytes every 20s stays alive past 40s total
    act(() => {
      jest.advanceTimersByTime(20000);
      progressCb({ received: 1024, total: 4096, percent: 25 });
      jest.advanceTimersByTime(20000);
      progressCb({ received: 2048, total: 4096, percent: 50 });
    });

    expect(mockCancelPdfDownload).not.toHaveBeenCalled();
    expect(renderer.root.findByProps({ testID: "pdf-load-percent" }).props.children).toEqual([50, "%"]);

    // Stall for full 30s with no new bytes -> cancels and shows Page unavailable + Retry
    act(() => {
      jest.advanceTimersByTime(PDF_STALL_TIMEOUT_MS);
    });

    expect(mockCancelPdfDownload).toHaveBeenCalledWith(pdfItem.frontPdf.uri);
    const texts = renderer.root.findAllByType(Text).map((n) => n.props.children);
    expect(texts).toContain("Page unavailable");

    const retryBtn = renderer.root.findByType("MockAppButton");
    expect(retryBtn.props.title).toBe("Retry");

    // Tap Retry -> restarts download
    await act(async () => {
      retryBtn.props.onPress();
      await flush();
    });

    expect(mockDownloadPdfWithProgress).toHaveBeenCalledTimes(2);
    expect(
      renderer.root.findAllByProps({ testID: "pdf-loader-overlay" }).length,
    ).toBeGreaterThan(0);

    // Resolve retry cleanly to avoid dangling promise
    await act(async () => {
      resolveDownload("file:///mock/docs/pdf_cache/retry.pdf");
      await flush();
    });
  });
});
