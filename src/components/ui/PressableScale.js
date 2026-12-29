import React, { useRef } from "react";
import { Animated, Pressable } from "react-native";
import { LAYOUT } from "../../constants/layout";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function PressableScale({
  children,
  style,
  scaleTo = LAYOUT.motion.pressedScale,
  onPressIn,
  onPressOut,
  disabled = false,
  ...props
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = (event) => {
    Animated.spring(scale, {
      toValue: scaleTo,
      useNativeDriver: true,
      tension: LAYOUT.motion.springTension,
      friction: LAYOUT.motion.springFriction,
    }).start();
    if (onPressIn) onPressIn(event);
  };

  const handlePressOut = (event) => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      tension: LAYOUT.motion.springTension,
      friction: LAYOUT.motion.springFriction,
    }).start();
    if (onPressOut) onPressOut(event);
  };

  return (
    <AnimatedPressable
      {...props}
      disabled={disabled}
      accessibilityState={{
        ...(props.accessibilityState || {}),
        disabled,
      }}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        style,
        { transform: [{ scale }], opacity: disabled ? 0.5 : 1 },
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}
