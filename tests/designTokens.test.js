import { COLORS } from "../src/constants/colors";
import { TOPOGRAPHY } from "../src/constants/typography";

const relativeLuminance = (hexColor) => {
  const channels = hexColor
    .slice(1)
    .match(/.{2}/g)
    .map((channel) => parseInt(channel, 16) / 255)
    .map((channel) =>
      channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4,
    );

  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
};

const contrastRatio = (foreground, background) => {
  const luminances = [
    relativeLuminance(foreground),
    relativeLuminance(background),
  ].sort((a, b) => b - a);

  return (luminances[0] + 0.05) / (luminances[1] + 0.05);
};

describe("semantic design tokens", () => {
  test.each([
    ["primary on white", COLORS.primary, COLORS.white],
    ["primary text on app background", COLORS.textPrimary, COLORS.background],
    ["secondary text on surface", COLORS.textSecondary, COLORS.surface],
  ])("%s meets WCAG AA normal-text contrast", (_name, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });

  test("typography roles expose the shared heading and body hierarchy", () => {
    expect(TOPOGRAPHY).toEqual(
      expect.objectContaining({
        h1: expect.any(Object),
        h2: expect.any(Object),
        body: expect.any(Object),
        caption: expect.any(Object),
      }),
    );
  });
});
