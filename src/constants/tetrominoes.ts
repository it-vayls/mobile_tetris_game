import { Tetromino, TetrominoType } from '../types/tetris';

export const BOARD_COLS = 10;
export const BOARD_ROWS = 20;

export const EMPTY_CELL_COLOR = '#15212F';
export const BOARD_BORDER_COLOR = '#2A3A4E';
export const CLEARING_CELL_COLOR = '#FF3434';
export const ICE_CELL_COLOR = '#4CC9F0';

export const BASE_DROP_INTERVAL_MS = 850;
export const MIN_DROP_INTERVAL_MS = 90;
export const SPEED_STEP_MS = 85;
export const LEVEL_SCORE_TARGETS = [0, 500, 1200, 2200, 3600, 5400, 7600, 10200, 13200, 16600];

export const LINE_SCORE: Record<number, number> = {
  1: 100,
  2: 300,
  3: 500,
  4: 800
};

export const TETROMINOES: Record<TetrominoType, Tetromino> = {
  I: {
    type: 'I',
    color: ICE_CELL_COLOR,
    shape: [[1, 1, 1, 1]]
  },
  O: {
    type: 'O',
    color: ICE_CELL_COLOR,
    shape: [
      [1, 1],
      [1, 1]
    ]
  },
  T: {
    type: 'T',
    color: ICE_CELL_COLOR,
    shape: [
      [0, 1, 0],
      [1, 1, 1]
    ]
  },
  S: {
    type: 'S',
    color: ICE_CELL_COLOR,
    shape: [
      [0, 1, 1],
      [1, 1, 0]
    ]
  },
  Z: {
    type: 'Z',
    color: ICE_CELL_COLOR,
    shape: [
      [1, 1, 0],
      [0, 1, 1]
    ]
  },
  J: {
    type: 'J',
    color: ICE_CELL_COLOR,
    shape: [
      [1, 0, 0],
      [1, 1, 1]
    ]
  },
  L: {
    type: 'L',
    color: ICE_CELL_COLOR,
    shape: [
      [0, 0, 1],
      [1, 1, 1]
    ]
  },
  P: {
    type: 'P',
    color: ICE_CELL_COLOR,
    shape: [
      [1, 1],
      [1, 1],
      [1, 0]
    ]
  },
  U: {
    type: 'U',
    color: ICE_CELL_COLOR,
    shape: [
      [1, 0, 1],
      [1, 1, 1]
    ]
  },
  V: {
    type: 'V',
    color: ICE_CELL_COLOR,
    shape: [
      [1, 0, 0],
      [1, 0, 0],
      [1, 1, 1]
    ]
  },
  W: {
    type: 'W',
    color: ICE_CELL_COLOR,
    shape: [
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 1]
    ]
  },
  X: {
    type: 'X',
    color: ICE_CELL_COLOR,
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0]
    ]
  },
  Y: {
    type: 'Y',
    color: ICE_CELL_COLOR,
    shape: [
      [0, 1],
      [1, 1],
      [0, 1],
      [0, 1]
    ]
  }
};
