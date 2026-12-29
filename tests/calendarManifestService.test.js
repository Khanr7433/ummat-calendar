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

  test("bundled manifest conforms to the version 1 runtime contract", () => {
    expect(validateManifest(CalendarManifestService.getBundledManifest())).toBe(
      true,
    );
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

    expect(
      validateManifest({
        schemaVersion: 1,
        years: {
          2028: makeMonths((id) =>
            id % 2 === 0
              ? {
                  frontPdf: { uri: `https://example.com/${id}.pdf` },
                  backImage: { uri: `https://example.com/${id}.jpg` },
                }
              : {
                  frontImage: { uri: `https://example.com/${id}.jpg` },
                  backPdf: { uri: `https://example.com/${id}.pdf` },
                },
          ),
        },
      }),
    ).toBe(true);
  });

  test("preserves permissive handling of optional media with no URI", () => {
    expect(
      validateManifest({
        schemaVersion: 1,
        years: {
          2027: makeMonths(() => ({
            frontImage: { uri: "https://example.com/front.jpg" },
            backImage: null,
            backPdf: {},
          })),
        },
      }),
    ).toBe(true);
  });

  test("rejects malformed manifests, insecure URLs, and empty required URIs", () => {
    expect(validateManifest(null)).toBe(false);
    expect(validateManifest({ schemaVersion: 1, years: { 2027: [] } })).toBe(
      false,
    );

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

    expect(
      validateManifest({
        schemaVersion: 1,
        years: {
          2027: makeMonths(() => ({
            frontImage: { uri: "https://example.com/front.jpg" },
            backPdf: { uri: "http://example.com/back.pdf" },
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
