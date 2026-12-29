// @ts-check

import { Alert, Linking } from "react-native";

/**
 * Safely open an external URL (mailto:, https://) with a friendly fallback alert.
 * @param {string} url
 */
export async function openSafeUrl(url) {
  try {
    await Linking.openURL(url);
  } catch (error) {
    if (__DEV__) {
      console.warn("Unable to open URL:", url, error);
    }
    const cleanAddress = url.replace(/^mailto:/, "");
    Alert.alert(
      "Unable to Open Link",
      url.startsWith("mailto:")
        ? `No email app was found. You can reach us at:\n${cleanAddress}`
        : `Could not open:\n${cleanAddress}`,
    );
  }
}
