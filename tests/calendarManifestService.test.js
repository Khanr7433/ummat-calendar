jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

const AsyncStorage = require("@react-native-async-storage/async-storage");
const CalendarManifestService = require("../src/services/CalendarManifestService").default;
const {
  validateManifest,
  resolveActiveCalendar,
} = require("../src/services/CalendarManifestService");

const makeMonths = (extra = () => ({ frontImage: { uri: "https://example.com/p.jpg" } })) =>
  Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    monthName: `Month${i + 1}`,
    ...extra(i + 1),
  }));

describe("CalendarManifestService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("validates image-only, PDF-only, and mixed HTTPS manifests", () => {
    expect(validateManifest({ schemaVersion: 1, years: { 2026: makeMonths() } })).toBe(true);
    expect(
      validateManifest({
        schemaVersion: 1,
        years: {
          2027: makeMonths(() => ({
            frontPdf: { uri: "https://example.com/front.pdf" },
            backPdf: { uri: "https://example.com/back.pdf" },
          })),
        },
      }),
    ).toBe(true);
  });

  test("rejects insecure http:// PDF URLs and empty URIs", () => {
    expect(
      validateManifest({
        schemaVersion: 1,
        years: {
          2027: makeMonths(() => ({
            frontPdf: { uri: "http://example.com/front.pdf" },
          })),
        },
      }),
    ).toBe(false);

    expect(
      validateManifest({
        schemaVersion: 1,
        years: {
          2027: makeMonths(() => ({
            frontPdf: { uri: "" },
          })),
        },
      }),
    ).toBe(false);
  });

  test("resolves current -> previous-year -> unavailable fallback", () => {
    const manifest = {
      schemaVersion: 1,
      years: { 2026: makeMonths(), 2027: makeMonths() },
    };

    expect(resolveActiveCalendar(manifest, 2027)).toMatchObject({
      selectedYear: "2027",
      status: "current",
    });
    expect(resolveActiveCalendar(manifest, 2028)).toMatchObject({
      selectedYear: "2027",
      status: "previous-year",
    });
    expect(resolveActiveCalendar(manifest, 2030)).toMatchObject({
      selectedYear: null,
      status: "unavailable",
      months: [],
    });
  });

  test("ignores stale cached manifest older than bundled manifest", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(
      JSON.stringify({
        schemaVersion: 1,
        updatedAt: "2020-01-01T00:00:00Z",
        years: { 2026: makeMonths() },
      }),
    );

    const cached = await CalendarManifestService.loadCachedManifest();
    expect(cached).toBeNull();
  });
});
