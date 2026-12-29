// @ts-check

import ReactNativeBlobUtil from "react-native-blob-util";
import SHA1 from "crypto-js/sha1";
import CalendarManifestService from "./CalendarManifestService";

/** @typedef {import("../types/calendar").CalendarManifest} CalendarManifest */
/** @typedef {import("../types/calendar").CalendarMonthEntry} CalendarMonthEntry */

const PDF_CACHE_DIR = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/pdf_cache`;
const PREFETCH_CONCURRENCY = 2;

/** @type {Set<string>} */
const inFlightUrls = new Set();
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
 * Prefetch a single HTTPS PDF directly into persistent disk cache.
 * Never touches native libpdfium, so it is completely thread-safe.
 * @param {string} uri
 * @returns {Promise<boolean>}
 */
export async function prefetchSinglePdf(uri) {
  if (!uri || !uri.startsWith("https://") || inFlightUrls.has(uri)) {
    return false;
  }

  await ensureCacheDir();
  const cacheFile = getPdfCachePath(uri);
  const tempFile = `${cacheFile}.prefetch.tmp`;

  inFlightUrls.add(uri);
  try {
    const exists = await ReactNativeBlobUtil.fs.exists(cacheFile);
    if (exists) {
      const stat = await ReactNativeBlobUtil.fs.stat(cacheFile);
      if (Number(stat?.size) > 0) {
        return true;
      }
    }

    const res = await ReactNativeBlobUtil.config({
      path: tempFile,
      trusty: false,
    }).fetch("GET", uri);

    const status = res?.info?.()?.status;
    if (status >= 200 && status < 300) {
      await ReactNativeBlobUtil.fs.unlink(cacheFile).catch(() => {});
      await ReactNativeBlobUtil.fs.mv(tempFile, cacheFile);
      return true;
    }

    await ReactNativeBlobUtil.fs.unlink(tempFile).catch(() => {});
    return false;
  } catch (error) {
    await ReactNativeBlobUtil.fs.unlink(tempFile).catch(() => {});
    if (__DEV__) console.warn("PDF prefetch skipped:", error);
    return false;
  } finally {
    inFlightUrls.delete(uri);
  }
}

/**
 * Download a list of PDF URLs with bounded concurrency.
 * @param {string[]} urls
 * @param {number} [concurrency]
 * @returns {Promise<void>}
 */
async function prefetchWithConcurrency(urls, concurrency = PREFETCH_CONCURRENCY) {
  const uniqueUrls = [...new Set(urls.filter((u) => u && u.startsWith("https://")))];
  let cursor = 0;

  const workers = Array.from(
    { length: Math.min(concurrency, uniqueUrls.length) },
    async () => {
      while (cursor < uniqueUrls.length) {
        const nextUrl = uniqueUrls[cursor++];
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
 * @param {CalendarMonthEntry[]} months
 * @param {number} activeIndex
 * @returns {Promise<void>}
 */
export async function prefetchNeighbors(months, activeIndex) {
  try {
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
