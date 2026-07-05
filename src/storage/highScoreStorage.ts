import AsyncStorage from '@react-native-async-storage/async-storage';

const HIGH_SCORE_KEY = '@mobile_tetris_high_score';

export async function loadHighScore(): Promise<number> {
  try {
    const savedHighScore = await AsyncStorage.getItem(HIGH_SCORE_KEY);
    return savedHighScore ? Number(savedHighScore) : 0;
  } catch {
    return 0;
  }
}

export async function saveHighScore(score: number): Promise<void> {
  try {
    await AsyncStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    // High score persistence should never break the game session.
  }
}
