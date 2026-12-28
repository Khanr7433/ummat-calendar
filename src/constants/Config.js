export const APP_CONFIG = {
  // API Configuration
  HIJRI_API_BASE: "https://api.aladhan.com/v1/gToHCalendar",
  // Hosted HTTPS manifest.json URL (edit calendar-manifest.json at repo root to add new years)
  CALENDAR_MANIFEST_URL:
    "https://raw.githubusercontent.com/Khanr7433/ummat-calendar/main/calendar-manifest.json",
  CALENDAR_MANIFEST_CACHE_KEY: "calendar_manifest_v1",
  CALENDAR_MANIFEST_TIMEOUT_MS: 15000,

  // Storage Keys
  SHARED_PREFS_NAME: "react-native",
  CACHE_KEY_PREFIX: "gtoh_cal_kara_v4_",

  // Widget Keys
  WIDGET_KEYS: {
    TOP_DATE: "widget_top_date",
    HIJRI_DATE: "widget_hijri_date",
  },

  // Hijri date offset configuration (aligned with printed Ummat Calendar)
  HIJRI: {
    ONLINE_DAY_OFFSET: -1,
    OFFLINE_DAY_OFFSET: -2,
  },

  // Location Configuration (For Moon Sighting alignment)
  LOCATION: {
    // Forced Location: New Delhi, India
    LATITUDE: 28.6139,
    LONGITUDE: 77.209,
    METHOD: 1, // University of Islamic Sciences, Karachi
  },

  // Background Tasks
  TASKS: {
    BACKGROUND_DATE_SYNC: "BACKGROUND_DATE_SYNC",
  },
};
