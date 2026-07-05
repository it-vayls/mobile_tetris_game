import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GameStatus } from '../types/tetris';

type GameStatsProps = {
  score: number;
  highScore: number;
  level: number;
  nextLevelScore: number | null;
  dropInterval: number;
  status: GameStatus;
  isPaused: boolean;
  isGameOver: boolean;
  onRestart: () => void;
  onTogglePause: () => void;
};

type StatActionButtonProps = {
  label: string;
  accessibilityLabel: string;
  disabled?: boolean;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
};

function StatActionButton({
  label,
  accessibilityLabel,
  disabled = false,
  onPress,
  variant = 'secondary'
}: StatActionButtonProps): React.JSX.Element {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        variant === 'primary' ? styles.primaryAction : styles.secondaryAction,
        disabled ? styles.disabledAction : null,
        pressed && !disabled ? styles.pressedAction : null
      ]}
    >
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

export function GameStats({
  score,
  highScore,
  level,
  nextLevelScore,
  dropInterval,
  status,
  isPaused,
  isGameOver,
  onRestart,
  onTogglePause
}: GameStatsProps): React.JSX.Element {
  const targetText = nextLevelScore === null ? 'MAX' : `${score}/${nextLevelScore}`;
  const speedText = `${(850 / dropInterval).toFixed(1)}x`;

  return (
    <View style={styles.container}>
      <View style={styles.statItem}>
        <Text style={styles.label}>Score</Text>
        <Text style={styles.value}>{score}</Text>
      </View>
      <View style={styles.statItem}>
        <Text style={styles.label}>Best</Text>
        <Text style={styles.value}>{highScore}</Text>
      </View>
      <View style={styles.statItem}>
        <Text style={styles.label}>Level</Text>
        <Text style={styles.value}>{level}</Text>
      </View>
      <View style={styles.statItem}>
        <Text style={styles.label}>Speed</Text>
        <Text style={styles.value}>{speedText}</Text>
      </View>
      <View style={styles.targetItem}>
        <View>
          <Text style={styles.label}>Next</Text>
          <Text style={styles.targetValue}>{targetText}</Text>
        </View>
        <View style={styles.actionGroup}>
          <StatActionButton
            label={isPaused ? '▶' : 'Ⅱ'}
            accessibilityLabel={isPaused ? 'Resume' : 'Pause'}
            disabled={isGameOver}
            onPress={onTogglePause}
          />
          <StatActionButton
            label="↻"
            accessibilityLabel="Restart"
            onPress={onRestart}
            variant="primary"
          />
        </View>
      </View>
      {status === 'gameOver' ? <Text style={styles.gameOver}>Game Over</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'stretch',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    width: '100%'
  },
  statItem: {
    alignItems: 'center',
    backgroundColor: '#172638',
    borderColor: '#26384D',
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 76,
    paddingHorizontal: 9,
    paddingVertical: 7
  },
  targetItem: {
    alignItems: 'center',
    backgroundColor: '#172638',
    borderColor: '#26384D',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    minWidth: 170,
    paddingHorizontal: 9,
    paddingVertical: 7
  },
  label: {
    color: '#8FA2B7',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase'
  },
  value: {
    color: '#F7FAFD',
    fontSize: 17,
    fontWeight: '800'
  },
  targetValue: {
    color: '#F7FAFD',
    fontSize: 15,
    fontWeight: '800'
  },
  actionGroup: {
    flexDirection: 'row',
    gap: 6
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: 7,
    height: 34,
    justifyContent: 'center',
    width: 34
  },
  secondaryAction: {
    backgroundColor: '#E6EDF5'
  },
  primaryAction: {
    backgroundColor: '#FFB347'
  },
  disabledAction: {
    opacity: 0.45
  },
  pressedAction: {
    transform: [{ scale: 0.96 }]
  },
  actionText: {
    color: '#172333',
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 22
  },
  gameOver: {
    alignSelf: 'center',
    color: '#FFB347',
    fontSize: 14,
    fontWeight: '900',
    minWidth: '100%',
    textAlign: 'center'
  }
});
