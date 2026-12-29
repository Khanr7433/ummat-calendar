// @ts-check

import ReactNativeBlobUtil from "react-native-blob-util";
import SHA1 from "crypto-js/sha1";
import CalendarManifestService from "./CalendarManifestService";

/** @typedef {import("../types/calendar").CalendarManifest} CalendarManifest */
/** @typedef {import("../types/calendar").CalendarMonthEntry} CalendarMonthEntry */
/**
 * @typedef {Object} PdfProgressEvent
 * @property {number} received
 * @property {number} total
 * @property {number | null} percent
 */
/** @typedef {(event: PdfProgressEvent) => void} PdfProgressListener */
/**
 * @typedef {Object} InFlightPdfTask
 * @property {Promise<string | null>} promise
 * @property {any} task
 * @property {PdfProgressEvent | null} lastEvent
 * @property {Set<PdfProgressListener>} listeners
 * @property {boolean} canceled
 */

const PDF_CACHE_DIR = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/pdf_cache`;
const PREFETCH_CONCURRENCY = 2;

/** @type {Map<string, InFlightPdfTask>} */
const inFlightTasks = new Map();
/** @type {string | null} */
let activeDownloadUrl = null;
/** @type {Promise<string | null> | null} */
let activeDownloadPromise = null;
let cacheDirReady = false;

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * @param {unknown} media
 * @returns {string | null}
 */
const getHttpsMediaUri = (media) => {
  if (!isRecord(media)) return null;
  const uri = media.uri;
  return typeof uri === "string" && uri.startsWith("https://") ? uri : null;
};

/**
 * Compute a safe clamped integer percentage (0..100), or null when total is missing/invalid.
 * @param {number} received
 * @param {number} total
 * @returns {number | null}
 */
export function computeProgressPercent(received, total) {
  const rec = Number(received);
  const tot = Number(total);
  if (!Number.isFinite(rec) || !Number.isFinite(tot) || tot <= 0 || rec < 0) {
    return null;
  }
  return Math.min(100, Math.max(0, Math.round((rec / tot) * 100)));
}

/**
 * Wait until the active priority PDF download (if any) settles.
 * @returns {Promise<void>}
 */
async function waitForActiveDownload() {
  while (activeDownloadPromise) {
    const pending = activeDownloadPromise;
    await pending.catch(() => null);
    if (activeDownloadPromise === pending) break;
  }
}

/**
 * Ensure persistent DocumentDir/pdf_cache exists (never evicted by Android low-storage cleanup).
 * @returns {Promise<void>}
 */
async function ensureCacheDir() {
  if (cacheDirReady) return;
  try {
    const exists = await ReactNativeBlobUtil.fs.exists(PDF_CACHE_DIR);
    if (!exists) {
      await ReactNativeBlobUtil.fs.mkdir(PDF_CACHE_DIR);
    }
    cacheDirReady = true;
  } catch (error) {
    if (__DEV__) console.warn("Failed to create PDF cache dir:", error);
  }
}

/**
 * Deterministic local cache path for a remote PDF URL.
 * @param {string} uri
 * @returns {string}
 */
export function getPdfCachePath(uri) {
  return `${PDF_CACHE_DIR}/${SHA1(uri)}.pdf`;
}

/**
 * Return a direct `file://` URI if the PDF is already cached on disk and non-empty.
 * @param {string | null | undefined} uri
 * @returns {Promise<string | null>}
 */
export async function getLocalPdfUri(uri) {
  if (!uri || !uri.startsWith("https://")) return null;
  try {
    const cacheFile = getPdfCachePath(uri);
    const exists = await ReactNativeBlobUtil.fs.exists(cacheFile);
    if (!exists) return null;
    const stat = await ReactNativeBlobUtil.fs.stat(cacheFile);
    if (Number(stat?.size) > 0) {
      return `file://${cacheFile}`;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Detach a progress listener from an in-flight PDF download.
 * @param {string | null | undefined} uri
 * @param {PdfProgressListener | undefined} listener
 */
export function unsubscribePdfProgress(uri, listener) {
  if (!uri || !listener) return;
  const entry = inFlightTasks.get(uri);
  if (entry) {
    entry.listeners.delete(listener);
  }
}

/**
 * Cancel an in-flight PDF download and remove its temporary file.
 * @param {string | null | undefined} uri
 */
export function cancelPdfDownload(uri) {
  if (!uri) return;
  const entry = inFlightTasks.get(uri);
  if (!entry) return;

  entry.canceled = true;
  entry.listeners.clear();
  try {
    entry.task?.cancel?.();
  } catch {
    // Ignore cancel errors from already-settled requests
  }
  const tempFile = `${getPdfCachePath(uri)}.prefetch.tmp`;
  void ReactNativeBlobUtil.fs.unlink(tempFile).catch(() => {});
  inFlightTasks.delete(uri);
  if (activeDownloadUrl === uri) {
    activeDownloadPromise = null;
  }
}

/**
 * Download an HTTPS PDF once into persistent disk cache with deduplicated progress events.
 * Returns the local `file://` URI on success, or `null` on failure/cancel.
 * @param {string} uri
 * @param {PdfProgressListener} [onProgress]
 * @param {{ priority?: boolean }} [options]
 * @returns {Promise<string | null>}
 */
export function downloadPdfWithProgress(uri, onProgress, options = {}) {
  if (!uri || !uri.startsWith("https://")) {
    return Promise.resolve(null);
  }

  const { priority = false } = options;
  const existing = inFlightTasks.get(uri);
  if (existing) {
    if (onProgress) {
      existing.listeners.add(onProgress);
      if (existing.lastEvent) {
        onProgress(existing.lastEvent);
      }
    }
    if (priority) {
      activeDownloadUrl = uri;
      activeDownloadPromise = existing.promise;
    }
    return existing.promise;
  }

  /** @type {Set<PdfProgressListener>} */
  const listeners = new Set();
  if (onProgress) listeners.add(onProgress);

  /** @type {InFlightPdfTask} */
  const entry = {
    promise: Promise.resolve(null),
    task: null,
    lastEvent: null,
    listeners,
    canceled: false,
  };

  /**
   * @param {number} received
   * @param {number} total
   */
  const emitProgress = (received, total) => {
    if (entry.canceled) return;
    const event = {
      received: Number(received) || 0,
      total: Number(total) || 0,
      percent: computeProgressPercent(received, total),
    };
    entry.lastEvent = event;
    for (const listener of entry.listeners) {
      try {
        listener(event);
      } catch {
        // Ignore listener errors so other subscribers continue receiving updates
      }
    }
  };

  const cacheFile = getPdfCachePath(uri);
  const tempFile = `${cacheFile}.prefetch.tmp`;

  const promise = (async () => {
    try {
      await ensureCacheDir();

      const localUri = await getLocalPdfUri(uri);
      if (localUri) {
        emitProgress(1, 1);
        return localUri;
      }

      if (entry.canceled) return null;

      const fetchTask = ReactNativeBlobUtil.config({
        path: tempFile,
        trusty: false,
      }).fetch("GET", uri);

      entry.task = fetchTask;

      if (typeof fetchTask?.progress === "function") {
        fetchTask.progress((received, total) => {
          emitProgress(received, total);
        });
      }

      const res = await fetchTask;
      if (entry.canceled) {
        await ReactNativeBlobUtil.fs.unlink(tempFile).catch(() => {});
        return null;
      }

      const status = res?.info?.()?.status;
      if (status >= 200 && status < 300) {
        await ReactNativeBlobUtil.fs.unlink(cacheFile).catch(() => {});
        await ReactNativeBlobUtil.fs.mv(tempFile, cacheFile);
        emitProgress(
          entry.lastEvent?.total || entry.lastEvent?.received || 1,
          entry.lastEvent?.total || entry.lastEvent?.received || 1,
        );
        return `file://${cacheFile}`;
      }

      await ReactNativeBlobUtil.fs.unlink(tempFile).catch(() => {});
      return null;
    } catch (error) {
      await ReactNativeBlobUtil.fs.unlink(tempFile).catch(() => {});
      if (__DEV__ && !entry.canceled) {
        console.warn("PDF download failed:", error);
      }
      return null;
    } finally {
      if (inFlightTasks.get(uri) === entry) {
        inFlightTasks.delete(uri);
      }
      entry.listeners.clear();
      if (activeDownloadUrl === uri) {
        activeDownloadPromise = null;
      }
    }
  })();

  entry.promise = promise;
  inFlightTasks.set(uri, entry);

  if (priority) {
    activeDownloadUrl = uri;
    activeDownloadPromise = promise;
  }

  return promise;
}

/**
 * Prefetch a single HTTPS PDF directly into persistent disk cache.
 * Never touches native libpdfium, so it is completely thread-safe.
 * @param {string} uri
 * @returns {Promise<boolean>}
 */
export async function prefetchSinglePdf(uri) {
  const localUri = await downloadPdfWithProgress(uri);
  return Boolean(localUri);
}

/**
 * Download a list of PDF URLs with bounded concurrency, deferring while an active priority PDF loads.
 * @param {string[]} urls
 * @param {number} [concurrency]
 * @returns {Promise<void>}
 */
async function prefetchWithConcurrency(urls, concurrency = PREFETCH_CONCURRENCY) {
  const uniqueUrls = [
    ...new Set(urls.filter((u) => u && u.startsWith("https://"))),
  ];
  let cursor = 0;

  const workers = Array.from(
    { length: Math.min(concurrency, uniqueUrls.length) },
    async () => {
      while (cursor < uniqueUrls.length) {
        await waitForActiveDownload();
        const nextUrl = uniqueUrls[cursor++];
        if (!nextUrl || nextUrl === activeDownloadUrl) continue;
        await prefetchSinglePdf(nextUrl);
      }
    },
  );

  await Promise.all(workers);
}

/**
 * Collect priority PDF URLs around a month index (current front+back, then next/prev).
 * @param {CalendarMonthEntry[]} months
 * @param {number} activeIndex
 * @returns {string[]}
 */
export function collectPriorityPdfUrls(months, activeIndex) {
  if (!Array.isArray(months) || months.length === 0) return [];

  const currentIdx = Math.min(Math.max(activeIndex, 0), months.length - 1);
  const orderedIndices = [
    currentIdx,
    (currentIdx + 1) % months.length,
    (currentIdx - 1 + months.length) % months.length,
  ];

  /** @type {string[]} */
  const urls = [];
  for (const idx of orderedIndices) {
    const entry = months[idx];
    const frontPdfUri = getHttpsMediaUri(entry.frontPdf);
    const backPdfUri = getHttpsMediaUri(entry.backPdf);
    if (frontPdfUri) urls.push(frontPdfUri);
    if (backPdfUri) urls.push(backPdfUri);
  }

  return [...new Set(urls)];
}

/**
 * Silently warm the persistent PDF cache for the current month and its neighbors.
 * Defers automatically while an active priority PDF download is in flight.
 * @param {CalendarMonthEntry[]} months
 * @param {number} activeIndex
 * @returns {Promise<void>}
 */
export async function prefetchNeighbors(months, activeIndex) {
  try {
    await waitForActiveDownload();
    const urls = collectPriorityPdfUrls(months, activeIndex);
    if (urls.length === 0) return;
    await prefetchWithConcurrency(urls, PREFETCH_CONCURRENCY);
  } catch (error) {
    if (__DEV__) console.warn("Neighbor PDF prefetch failed:", error);
  }
}

/**
 * Remove cached PDF files whose URLs are no longer referenced by any year in the manifest.
 * @param {CalendarManifest} manifest
 * @returns {Promise<number>}
 */
export async function pruneStalePdfs(manifest) {
  if (!manifest?.years || typeof manifest.years !== "object") return 0;
  try {
    await ensureCacheDir();
    /** @type {Set<string>} */
    const activeFiles = new Set();
    for (const months of Object.values(manifest.years)) {
      if (!Array.isArray(months)) continue;
      for (const entry of months) {
        const frontPdfUri = getHttpsMediaUri(entry.frontPdf);
        const backPdfUri = getHttpsMediaUri(entry.backPdf);
        if (frontPdfUri) activeFiles.add(`${SHA1(frontPdfUri)}.pdf`);
        if (backPdfUri) activeFiles.add(`${SHA1(backPdfUri)}.pdf`);
      }
    }

    const files = await ReactNativeBlobUtil.fs.ls(PDF_CACHE_DIR);
    let removed = 0;
    for (const file of files) {
      if (file.endsWith(".pdf") && !activeFiles.has(file)) {
        await ReactNativeBlobUtil.fs
          .unlink(`${PDF_CACHE_DIR}/${file}`)
          .catch(() => {});
        removed += 1;
      }
    }
    return removed;
  } catch (error) {
    if (__DEV__) console.warn("PDF cache pruning failed:", error);
    return 0;
  }
}

/**
 * Warm the persistent PDF disk cache while the splash screen is visible.
 * Downloads current month Front + Back concurrently first, then neighbors.
 * @returns {Promise<void>}
 */
export async function prefetchPriorityPdfs() {
  try {
    const now = new Date();
    const cached = await CalendarManifestService.loadCachedManifest();
    const manifest = cached || CalendarManifestService.getBundledManifest();
    const resolved = CalendarManifestService.resolveActiveCalendar(
      manifest,
      now.getFullYear(),
    );
    await prefetchNeighbors(resolved.months || [], now.getMonth());
  } catch (error) {
    if (__DEV__) console.warn("Priority PDF prefetch failed:", error);
  }
}

/**
 * Mark which PDF URL currently owns active priority (used by HomeScreen to pause neighbor prefetches).
 * @param {string | null | undefined} uri
 */
export function setActiveDownloadUrl(uri) {
  activeDownloadUrl = uri || null;
}

/**
 * Test helper to reset internal in-flight download tracking between tests.
 */
export function __resetPdfPrefetchStateForTests() {
  inFlightTasks.clear();
  activeDownloadUrl = null;
  activeDownloadPromise = null;
  cacheDirReady = false;
}
