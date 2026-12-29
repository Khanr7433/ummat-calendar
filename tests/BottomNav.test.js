import React from "react";
import { View } from "react-native";
import { act, create } from "react-test-renderer";

jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));

jest.mock("../src/context/AppContext", () => ({
  useUIModals: jest.fn(),
}));

jest.mock("../src/hooks/useScreenDimensions", () => ({
  useScreenDimensions: jest.fn(),
}));

jest.mock("../src/components/ui/PressableScale", () => {
  const React = require("react");
  return {
    __esModule: true,
    default: ({ children, ...props }) =>
      React.createElement("MockPressableScale", props, children),
  };
});

import BottomNav from "../src/components/BottomNav";
import { useUIModals } from "../src/context/AppContext";
import { useScreenDimensions } from "../src/hooks/useScreenDimensions";

describe("BottomNav decorative accent", () => {
  let renderer;
  let openReminders;
  let openSettings;

  beforeEach(() => {
    openReminders = jest.fn();
    openSettings = jest.fn();
    useUIModals.mockReturnValue({ openReminders, openSettings });
    useScreenDimensions.mockReturnValue({
      isTablet: false,
      contentMaxWidth: 640,
    });
  });

  afterEach(() => {
    act(() => renderer?.unmount());
    renderer = undefined;
    jest.clearAllMocks();
  });

  test("shows the same decorative accent on both accessible modal actions", () => {
    act(() => {
      renderer = create(React.createElement(BottomNav));
    });

    const accents = renderer.root.findAll(
      (node) =>
        node.type === View && node.props.testID === "bottom-nav-accent",
    );
    expect(accents).toHaveLength(2);
    expect(accents[0].props.style).toEqual(accents[1].props.style);
    expect(accents[0].props).toMatchObject({
      accessible: false,
      accessibilityElementsHidden: true,
      importantForAccessibility: "no",
    });

    const actions = renderer.root.findAllByType("MockPressableScale");
    expect(actions.map((action) => action.props.accessibilityRole)).toEqual([
      "button",
      "button",
    ]);
    expect(actions.map((action) => action.props.accessibilityLabel)).toEqual([
      "Open Reminders",
      "Open Settings",
    ]);
    expect(
      actions.every((action) => action.props.accessibilityState == null),
    ).toBe(true);

    act(() => {
      actions[0].props.onPress();
      actions[1].props.onPress();
    });
    expect(openReminders).toHaveBeenCalledTimes(1);
    expect(openSettings).toHaveBeenCalledTimes(1);
  });
});
