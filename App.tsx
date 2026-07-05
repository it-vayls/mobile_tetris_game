import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import { StatusBar } from 'expo-status-bar';
import { GameBoard } from './src/components/GameBoard';
import { GameControls } from './src/components/GameControls';
import { GameStats } from './src/components/GameStats';
import { loadHighScore, saveHighScore } from './src/storage/highScoreStorage';
import { ActivePiece, Board, GameStatus } from './src/types/tetris';
import {
  checkCollision,
  findFullRows,
  dropFloatingCellsOneStep,
  getBoardWithActivePiece,
  getDropInterval,
  getLevelForScore,
  getNextLevelScore,
  getScoreForClearedLines,
  markCompletedLinesForClear,
  mergePieceToBoard,
  movePieceDown,
  movePieceLeft,
  movePieceRight,
  processFullRowsStep,
  resetGame,
  rotatePiece,
  spawnNewPiece
} from './src/utils/tetrisLogic';

export default function App(): React.JSX.Element {
  const initialGame = useMemo(() => resetGame(), []);
  const [board, setBoard] = useState<Board>(initialGame.board);
  const [activePiece, setActivePiece] = useState<ActivePiece | null>(initialGame.piece);
  const [status, setStatus] = useState<GameStatus>('playing');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const hasSavedGameOverScore = useRef(false);
  const clearEffectOpacity = useRef(new Animated.Value(0)).current;
  const clearTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearSoundIndexRef = useRef(0);

  const clearSoundA = useAudioPlayer(require('./assets/sounds/clear.wav'));
  const clearSoundB = useAudioPlayer(require('./assets/sounds/clear.wav'));
  const tapSound = useAudioPlayer(require('./assets/sounds/tap.wav'));
  const rotateSound = useAudioPlayer(require('./assets/sounds/rotate.wav'));
  const dropSound = useAudioPlayer(require('./assets/sounds/drop.wav'));
  const levelSound = useAudioPlayer(require('./assets/sounds/level-up.wav'));
  const gameOverSound = useAudioPlayer(require('./assets/sounds/game-over.wav'));

  const level = getLevelForScore(score);
  const nextLevelScore = getNextLevelScore(score);
  const dropInterval = getDropInterval(level);
  const visibleBoard = getBoardWithActivePiece(board, activePiece);

  const replaySound = useCallback((player: ReturnType<typeof useAudioPlayer>) => {
    player.seekTo(0);
    player.play();
  }, []);

  const replayClearSound = useCallback(() => {
    const nextPlayer = clearSoundIndexRef.current % 2 === 0 ? clearSoundA : clearSoundB;
    clearSoundIndexRef.current += 1;
    replaySound(nextPlayer);
  }, [clearSoundA, clearSoundB, replaySound]);

  const playClearEffect = useCallback(
    () => {
      clearEffectOpacity.setValue(0);

      Animated.sequence([
        Animated.timing(clearEffectOpacity, {
          duration: 70,
          toValue: 1,
          useNativeDriver: true
        }),
        Animated.delay(120),
        Animated.timing(clearEffectOpacity, {
          duration: 120,
          toValue: 0,
          useNativeDriver: true
        })
      ]).start();
    },
    [clearEffectOpacity]
  );

  useEffect(() => {
    void loadHighScore().then(setHighScore);
  }, []);

  useEffect(
    () => () => {
      if (clearTimeoutRef.current) {
        clearTimeout(clearTimeoutRef.current);
      }
    },
    []
  );

  useEffect(() => {
    if (status !== 'gameOver' || hasSavedGameOverScore.current) {
      return;
    }

    hasSavedGameOverScore.current = true;
    replaySound(gameOverSound);

    if (score > highScore) {
      setHighScore(score);
      void saveHighScore(score);
    }
  }, [gameOverSound, highScore, replaySound, score, status]);

  const lockPieceAndContinue = useCallback(
    (piece: ActivePiece): void => {
      function spawnPieceFromBoard(nextBoard: Board): void {
        const nextSpawn = spawnNewPiece(nextBoard);

        setBoard(nextBoard);

        if (nextSpawn.isGameOver) {
          setActivePiece(null);
          setStatus('gameOver');
          return;
        }

        setActivePiece(nextSpawn.piece);
        setStatus('playing');
      }

      function fillOnceThenContinue(nextBoard: Board, scoreAtBoard: number): void {
        const fillStep = dropFloatingCellsOneStep(nextBoard);

        if (fillStep.movingCells.length === 0) {
          spawnPieceFromBoard(nextBoard);
          return;
        }

        setBoard(fillStep.board);
        clearTimeoutRef.current = setTimeout(() => {
          if (findFullRows(fillStep.board).length > 0) {
            settleBoardStep(fillStep.board, scoreAtBoard, true);
            return;
          }

          spawnPieceFromBoard(fillStep.board);
        }, 70);
      }

      function settleBoardStep(
        boardToSettle: Board,
        scoreBeforeSettle: number,
        allowPostClearFill = false
      ): void {
        const completedLineIndexes = findFullRows(boardToSettle);

        if (completedLineIndexes.length > 0) {
          const rowToClear = Math.max(...completedLineIndexes);
          const highlightedBoard = markCompletedLinesForClear(boardToSettle, [rowToClear]);

          setBoard(highlightedBoard);
          setActivePiece(null);
          setStatus('clearing');
          replayClearSound();
          playClearEffect();

          clearTimeoutRef.current = setTimeout(() => {
            const stepResult = processFullRowsStep(highlightedBoard);
            const nextScore = scoreBeforeSettle + getScoreForClearedLines(stepResult.linesCleared);
            const currentLevel = getLevelForScore(scoreBeforeSettle);
            const nextLevel = getLevelForScore(nextScore);

            setBoard(stepResult.board);
            setScore(nextScore);

            if (nextLevel > currentLevel) {
              replaySound(levelSound);
            }

            if (findFullRows(stepResult.board).length > 0) {
              settleBoardStep(stepResult.board, nextScore, true);
              return;
            }

            fillOnceThenContinue(stepResult.board, nextScore);
          }, 90);

          return;
        }

        if (allowPostClearFill) {
          fillOnceThenContinue(boardToSettle, scoreBeforeSettle);
          return;
        }

        spawnPieceFromBoard(boardToSettle);
      }

      settleBoardStep(mergePieceToBoard(board, piece), score, false);
    },
    [board, levelSound, playClearEffect, replayClearSound, replaySound, score]
  );

  const stepDown = useCallback((): void => {
    if (status !== 'playing' || !activePiece) {
      return;
    }

    const nextPosition = {
      row: activePiece.position.row + 1,
      col: activePiece.position.col
    };

    if (checkCollision(board, activePiece, nextPosition)) {
      lockPieceAndContinue(activePiece);
      return;
    }

    setActivePiece(movePieceDown(board, activePiece));
  }, [activePiece, board, lockPieceAndContinue, status]);

  useEffect(() => {
    if (status !== 'playing') {
      return undefined;
    }

    const intervalId = setInterval(stepDown, dropInterval);
    return () => clearInterval(intervalId);
  }, [dropInterval, status, stepDown]);

  const handleMoveLeft = useCallback(() => {
    if (status === 'playing') {
      replaySound(tapSound);
      setActivePiece((currentPiece) => (currentPiece ? movePieceLeft(board, currentPiece) : currentPiece));
    }
  }, [board, replaySound, status, tapSound]);

  const handleMoveRight = useCallback(() => {
    if (status === 'playing') {
      replaySound(tapSound);
      setActivePiece((currentPiece) => (currentPiece ? movePieceRight(board, currentPiece) : currentPiece));
    }
  }, [board, replaySound, status, tapSound]);

  const handleRotate = useCallback(() => {
    if (status === 'playing') {
      replaySound(rotateSound);
      setActivePiece((currentPiece) => (currentPiece ? rotatePiece(board, currentPiece) : currentPiece));
    }
  }, [board, replaySound, rotateSound, status]);

  const handleSoftDrop = useCallback(() => {
    if (status === 'playing') {
      replaySound(dropSound);
    }
    stepDown();
  }, [dropSound, replaySound, status, stepDown]);

  const handleTogglePause = useCallback(() => {
    replaySound(tapSound);
    setStatus((currentStatus) => {
      if (currentStatus === 'playing') {
        return 'paused';
      }

      if (currentStatus === 'paused') {
        return 'playing';
      }

      return currentStatus;
    });
  }, [replaySound, tapSound]);

  const handleRestart = useCallback(() => {
    replaySound(tapSound);
    const nextGame = resetGame();
    if (clearTimeoutRef.current) {
      clearTimeout(clearTimeoutRef.current);
      clearTimeoutRef.current = null;
    }

    setBoard(nextGame.board);
    setActivePiece(nextGame.piece);
    setScore(0);
    setStatus('playing');
    hasSavedGameOverScore.current = false;
  }, [replaySound, tapSound]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.container}>
        <View style={styles.header}>
          <Image source={require('./assets/icon.png')} style={styles.logo} />
          <View style={styles.titleGroup}>
            <Text style={styles.title}>Frostfall Blocks</Text>
            <Text style={styles.subtitle}>Ice frost puzzle</Text>
          </View>
        </View>
        <GameStats
          score={score}
          highScore={highScore}
          level={level}
          nextLevelScore={nextLevelScore}
          dropInterval={dropInterval}
          status={status}
          isGameOver={status === 'gameOver' || status === 'clearing'}
          isPaused={status === 'paused'}
          onRestart={handleRestart}
          onTogglePause={handleTogglePause}
        />
        <View style={styles.boardWrap}>
          <GameBoard board={visibleBoard} />
          <Animated.View
            pointerEvents="none"
            style={[styles.clearEffect, { opacity: clearEffectOpacity }]}
          />
          {status === 'paused' ? (
            <View pointerEvents="none" style={styles.pauseOverlay}>
              <Text style={styles.pauseOverlayText}>Paused</Text>
            </View>
          ) : null}
        </View>
        <GameControls
          disabled={status !== 'playing'}
          onMoveLeft={handleMoveLeft}
          onMoveRight={handleMoveRight}
          onRotate={handleRotate}
          onSoftDrop={handleSoftDrop}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#101820',
    flex: 1
  },
  container: {
    alignItems: 'center',
    flex: 1,
    gap: 6,
    justifyContent: 'flex-start',
    paddingBottom: 34,
    paddingHorizontal: 0,
    paddingTop: 14
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    width: '100%'
  },
  logo: {
    borderRadius: 10,
    height: 42,
    width: 42
  },
  titleGroup: {
    justifyContent: 'center'
  },
  title: {
    color: '#F7FAFD',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 0
  },
  subtitle: {
    color: '#8FA2B7',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
    textTransform: 'uppercase'
  },
  boardWrap: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  clearEffect: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 216, 77, 0.18)',
    borderColor: 'rgba(255, 216, 77, 0.45)',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    bottom: 2,
    left: 2,
    position: 'absolute',
    right: 2,
    top: 2
  },
  pauseOverlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(16, 24, 32, 0.72)',
    borderRadius: 8,
    bottom: 2,
    justifyContent: 'center',
    left: 2,
    position: 'absolute',
    right: 2,
    top: 2
  },
  pauseOverlayText: {
    color: '#F7FAFD',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 0
  }
});
