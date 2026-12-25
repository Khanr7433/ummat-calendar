import { useWindowDimensions } from "react-native";
import { LAYOUT } from "../constants/layout";

export const useScreenDimensions = () => {
  const { width, height, fontScale } = useWindowDimensions();

  const isCompact = width < LAYOUT.breakpoints.compactWidth;
  const isShort = height < LAYOUT.breakpoints.smallHeight;
  const isVeryShort = height < LAYOUT.breakpoints.shortHeight;
  const isTablet = width >= LAYOUT.breakpoints.tabletWidth;
  const isLandscape = width > height;

  return {
    width,
    height,
    fontScale,
    isCompact,
    isShort,
    isVeryShort,
    isSmallDevice: isShort,
    isTablet,
    isLandscape,
    contentMaxWidth: LAYOUT.breakpoints.contentMaxWidth,
    sheetMaxWidth: LAYOUT.breakpoints.sheetMaxWidth,
  };
};
