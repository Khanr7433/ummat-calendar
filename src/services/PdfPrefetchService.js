// @ts-check

import ReactNativeBlobUtil from "react-native-blob-util";
import SHA1 from "crypto-js/sha1";
import CalendarManifestService from "./CalendarManifestService";

/** @type {Set<string>} */
const inFlightUrls = new Set();

/**
 * Prefetch a single HTTPS PDF directly into react-native-pdf's exact SHA-1 disk cache path.
 * Never touches native libpdfium, so it is completely thread-safe.
 * @param {string} uri
 * @returns {Promise<boolean>}
 */
async function prefetchSinglePdf(uri) {
  if (!uri || !uri.startsWith("https://") || inFlightUrls.has(uri)) {
    return false;
  }

  const filename = `${SHA1(uri)}.pdf`;
  const cacheFile = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${filename}`;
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
 * Collect priority PDF URLs for the active year (current month front+back, then neighbors).
 * @param {Date} [now]
 * @returns {Promise<string[]>}
 */
async function getPriorityPdfUrls(now = new Date()) {
  const cached = await CalendarManifestService.loadCachedManifest();
  const manifest = cached || CalendarManifestService.getBundledManifest();
  const resolved = CalendarManifestService.resolveActiveCalendar(
    manifest,
    now.getFullYear(),
  );
  const months = resolved.months || [];
  if (months.length === 0) return [];

  const currentIdx = Math.min(Math.max(now.getMonth(), 0), months.length - 1);
  const orderedIndices = [
    currentIdx,
    (currentIdx + 1) % months.length,
    (currentIdx - 1 + months.length) % months.length,
  ];

  /** @type {string[]} */
  const urls = [];
  for (const idx of orderedIndices) {
    const entry = months[idx];
    if (entry?.frontPdf?.uri) urls.push(entry.frontPdf.uri);
    if (entry?.backPdf?.uri) urls.push(entry.backPdf.uri);
  }

  return [...new Set(urls)];
}

/**
 * Silently warm the PDF disk cache in the background while the splash screen is visible.
 * Downloads sequentially to avoid saturating mobile bandwidth.
 * @returns {Promise<void>}
 */
export async function prefetchPriorityPdfs() {
  try {
    const urls = await getPriorityPdfUrls(new Date());
    for (const uri of urls) {
      await prefetchSinglePdf(uri);
    }
  } catch (error) {
    if (__DEV__) console.warn("Priority PDF prefetch failed:", error);
  }
}
