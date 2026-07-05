import React, { useCallback, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type GameControlsProps = {
  disabled?: boolean;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onRotate: () => void;
  onSoftDrop: () => void;
};

type ControlButtonProps = {
  label: string;
  hint: string;
  onPress: () => void;
  disabled?: boolean;
  repeat?: boolean;
  variant?: 'primary' | 'secondary';
};

const INITIAL_REPEAT_MS = 165;
const FAST_REPEAT_MS = 52;
const ACCELERATION_STEP_MS = 18;
const ACCELERATION_EVERY_MS = 180;

function getRepeatDelay(heldForMs: number): number {
  const accelerationSteps = Math.floor(heldForMs / ACCELERATION_EVERY_MS);
  return Math.max(FAST_REPEAT_MS, INITIAL_REPEAT_MS - accelerationSteps * ACCELERATION_STEP_MS);
}

function ControlButton({
  label,
  hint,
  onPress,
  disabled = false,
  repeat = false,
  variant = 'secondary'
}: ControlButtonProps): React.JSX.Element {
  const repeatTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdStartedAtRef = useRef(0);
  const onPressRef = useRef(onPress);

  useEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  const stopRepeat = useCallback(() => {
    if (repeatTimeoutRef.current) {
      clearTimeout(repeatTimeoutRef.current);
      repeatTimeoutRef.current = null;
    }
  }, []);

  const queueRepeat = useCallback(() => {
    const heldForMs = Date.now() - holdStartedAtRef.current;
    const delay = getRepeatDelay(heldForMs);

    repeatTimeoutRef.current = setTimeout(() => {
      onPressRef.current();
      queueRepeat();
    }, delay);
  }, []);

  useEffect(() => stopRepeat, [stopRepeat]);

  const handlePressIn = useCallback(() => {
    if (disabled || !repeat) {
      return;
    }

    holdStartedAtRef.current = Date.now();
    onPressRef.current();
    stopRepeat();
    queueRepeat();
  }, [disabled, queueRepeat, repeat, stopRepeat]);

  return (
    <Pressable
      accessibilityLabel={hint}
      accessibilityRole="button"
      disabled={disabled}
      onPress={repeat ? undefined : onPress}
      onPressIn={handlePressIn}
      onPressOut={stopRepeat}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' ? styles.primaryButton : styles.secondaryButton,
        disabled ? styles.disabledButton : null,
        pressed && !disabled ? styles.pressedButton : null
      ]}
    >
      <Text style={[styles.iconText, variant === 'primary' ? styles.primaryButtonText : null]}>{label}</Text>
    </Pressable>
  );
}

export function GameControls({
  disabled = false,
  onMoveLeft,
  onMoveRight,
  onRotate,
  onSoftDrop
}: GameControlsProps): React.JSX.Element {
  return (
    <View style={styles.container}>
      <ControlButton label="‹" hint="Left" disabled={disabled} repeat onPress={onMoveLeft} />
      <ControlButton label="↻" hint="Rotate" disabled={disabled} onPress={onRotate} />
      <ControlButton label="⌄" hint="Drop" disabled={disabled} repeat onPress={onSoftDrop} />
      <ControlButton label="›" hint="Right" disabled={disabled} repeat onPress={onMoveRight} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
    justifyContent: 'center',
    width: '100%'
  },
  button: {
    alignItems: 'center',
    borderRadius: 8,
    height: 42,
    justifyContent: 'center',
    width: 58
  },
  secondaryButton: {
    backgroundColor: '#E6EDF5'
  },
  primaryButton: {
    backgroundColor: '#FFB347'
  },
  disabledButton: {
    opacity: 0.45
  },
  pressedButton: {
    transform: [{ scale: 0.97 }]
  },
  iconText: {
    color: '#172333',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 27
  },
  primaryButtonText: {
    color: '#1D1307'
  }
});
