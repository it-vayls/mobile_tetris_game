export type TetrominoType =
  | 'I'
  | 'O'
  | 'T'
  | 'S'
  | 'Z'
  | 'J'
  | 'L'
  | 'P'
  | 'U'
  | 'V'
  | 'W'
  | 'X'
  | 'Y';

export type Cell = {
  filled: boolean;
  color: string;
};

export type Board = Cell[][];

export type Position = {
  row: number;
  col: number;
};

export type Tetromino = {
  type: TetrominoType;
  shape: number[][];
  color: string;
};

export type ActivePiece = {
  tetromino: Tetromino;
  position: Position;
};

export type GameStatus = 'ready' | 'playing' | 'paused' | 'clearing' | 'gameOver';

export type ClearLinesResult = {
  board: Board;
  linesCleared: number;
};

export type MovingCell = {
  from: Position;
  to: Position;
};

export type BoardStepResult = {
  board: Board;
  linesCleared: number;
  clearedRowIndex: number | null;
  movingCells: MovingCell[];
  didMove: boolean;
};
