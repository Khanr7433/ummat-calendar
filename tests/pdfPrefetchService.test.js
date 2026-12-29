const mockExists = jest.fn();
const mockMkdir = jest.fn();
const mockStat = jest.fn();
const mockUnlink = jest.fn();
const mockMv = jest.fn();
const mockLs = jest.fn();
const mockFetch = jest.fn();
const mockConfig = jest.fn(() => ({ fetch: mockFetch }));

jest.mock("react-native-blob-util", () => ({
  fs: {
    dirs: { DocumentDir: "/mock/docs" },
    exists: (...args) => mockExists(...args),
    mkdir: (...args) => mockMkdir(...args),
    stat: (...args) => mockStat(...args),
    unlink: (...args) => mockUnlink(...args),
    mv: (...args) => mockMv(...args),
    ls: (...args) => mockLs(...args),
  },
  config: (...args) => mockConfig(...args),
}));

jest.mock("../src/services/CalendarManifestService", () => ({
  loadCachedManifest: jest.fn(),
  getBundledManifest: jest.fn(),
  resolveActiveCalendar: jest.fn(),
}));

import {
  computeProgressPercent,
  downloadPdfWithProgress,
  cancelPdfDownload,
  prefetchNeighbors,
  __resetPdfPrefetchStateForTests,
} from "../src/services/PdfPrefetchService";

const createDeferredFetch = () => {
  let progressCb = null;
  let resolveFetch = null;
  const cancel = jest.fn();

  const promise = new Promise((resolve) => {
    resolveFetch = resolve;
  });

  promise.progress = (cb) => {
    progressCb = cb;
    return promise;
  };
  promise.cancel = cancel;

  return {
    task: promise,
    emitProgress: (received, total) => progressCb?.(received, total),
    resolve: (status = 200) => resolveFetch({ info: () => ({ status }) }),
    cancel,
  };
};

const flushMicrotasks = async (ticks = 12) => {
  for (let i = 0; i < ticks; i += 1) {
    await Promise.resolve();
  }
};

describe("PdfPrefetchService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    __resetPdfPrefetchStateForTests();
    mockExists.mockResolvedValue(false);
    mockMkdir.mockResolvedValue(undefined);
    mockStat.mockResolvedValue({ size: 0 });
    mockUnlink.mockResolvedValue(undefined);
    mockMv.mockResolvedValue(undefined);
    mockLs.mockResolvedValue([]);
  });

  describe("computeProgressPercent", () => {
    test("computes clamped rounded percentages for valid byte counts", () => {
      expect(computeProgressPercent(0, 100)).toBe(0);
      expect(computeProgressPercent(42, 100)).toBe(42);
      expect(computeProgressPercent(150, 100)).toBe(100);
      expect(computeProgressPercent(1, 3)).toBe(33);
    });

    test("returns null when total is missing, zero, negative, or non-finite", () => {
      expect(computeProgressPercent(50, 0)).toBeNull();
      expect(computeProgressPercent(50, -1)).toBeNull();
      expect(computeProgressPercent(50, NaN)).toBeNull();
      expect(computeProgressPercent(50, Infinity)).toBeNull();
      expect(computeProgressPercent(50, undefined)).toBeNull();
      expect(computeProgressPercent(-10, 100)).toBeNull();
    });
  });

  describe("downloadPdfWithProgress", () => {
    test("deduplicates concurrent subscribers into a single network request", async () => {
      const deferred = createDeferredFetch();
      mockFetch.mockReturnValueOnce(deferred.task);

      const url = "https://example.com/2027-01.pdf";
      const listenerA = jest.fn();
      const listenerB = jest.fn();

      const p1 = downloadPdfWithProgress(url, listenerA, { priority: true });
      const p2 = downloadPdfWithProgress(url, listenerB);

      // Flush ensureCacheDir + getLocalPdfUri awaits
      await flushMicrotasks();

      expect(mockFetch).toHaveBeenCalledTimes(1);

      deferred.emitProgress(50, 100);
      expect(listenerA).toHaveBeenCalledWith({
        received: 50,
        total: 100,
        percent: 50,
      });
      expect(listenerB).toHaveBeenCalledWith({
        received: 50,
        total: 100,
        percent: 50,
      });

      deferred.resolve(200);
      const [uri1, uri2] = await Promise.all([p1, p2]);
      expect(uri1).toMatch(/^file:\/\/\/mock\/docs\/pdf_cache\/.+\.pdf$/);
      expect(uri1).toBe(uri2);
    });

    test("cancelPdfDownload cancels active task and removes temp file", async () => {
      const deferred = createDeferredFetch();
      mockFetch.mockReturnValueOnce(deferred.task);

      const url = "https://example.com/stall.pdf";
      const p = downloadPdfWithProgress(url, undefined, { priority: true });

      await flushMicrotasks();

      cancelPdfDownload(url);
      expect(deferred.cancel).toHaveBeenCalledTimes(1);
      expect(mockUnlink).toHaveBeenCalled();

      deferred.resolve(200);
      const result = await p;
      expect(result).toBeNull();
    });
  });

  describe("neighbor prefetch deferral", () => {
    test("waits for active priority download before starting neighbor fetches", async () => {
      const activeUrl = "https://example.com/active.pdf";
      const neighborUrl = "https://example.com/neighbor.pdf";

      const activeFetch = createDeferredFetch();
      const neighborFetch = createDeferredFetch();

      mockFetch.mockImplementation((_method, uri) => {
        if (uri === activeUrl) return activeFetch.task;
        if (uri === neighborUrl) return neighborFetch.task;
        return createDeferredFetch().task;
      });

      const activePromise = downloadPdfWithProgress(activeUrl, undefined, {
        priority: true,
      });

      await flushMicrotasks();

      const months = [
        { frontPdf: { uri: activeUrl } },
        { frontPdf: { uri: neighborUrl } },
      ];
      const neighborsPromise = prefetchNeighbors(months, 0);

      // Give microtasks a chance to run — neighbor must NOT start yet
      await flushMicrotasks();
      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch).toHaveBeenCalledWith("GET", activeUrl);

      // Finish active download -> neighbor may now start
      activeFetch.resolve(200);
      await activePromise;

      await flushMicrotasks();
      expect(mockFetch).toHaveBeenCalledWith("GET", neighborUrl);

      neighborFetch.resolve(200);
      await neighborsPromise;
    });
  });
});
