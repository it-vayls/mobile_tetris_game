import {
  BASE_DROP_INTERVAL_MS,
  BOARD_COLS,
  BOARD_ROWS,
  CLEARING_CELL_COLOR,
  EMPTY_CELL_COLOR,
  ICE_CELL_COLOR,
  LEVEL_SCORE_TARGETS,
  LINE_SCORE,
  MIN_DROP_INTERVAL_MS,
  SPEED_STEP_MS,
  TETROMINOES
} from '../constants/tetrominoes';
import { ActivePiece, Board, BoardStepResult, Cell, ClearLinesResult, MovingCell, Position, Tetromino } from '../types/tetris';

const tetrominoKeys = Object.keys(TETROMINOES) as Array<keyof typeof TETROMINOES>;

export function createEmptyCell(): Cell {
  return {
    filled: false,
    color: EMPTY_CELL_COLOR
  };
}

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_ROWS }, () =>
    Array.from({ length: BOARD_COLS }, () => createEmptyCell())
  );
}

export function getRandomTetromino(): Tetromino {
  const randomKey = tetrominoKeys[Math.floor(Math.random() * tetrominoKeys.length)];
  const tetromino = TETROMINOES[randomKey];
  let shape = tetromino.shape.map((row) => [...row]);
  const rotations = Math.floor(Math.random() * 4);

  if (Math.random() > 0.5) {
    shape = flipMatrixHorizontally(shape);
  }

  for (let index = 0; index < rotations; index += 1) {
    shape = rotateMatrix(shape);
  }

  return {
    ...tetromino,
    shape
  };
}

export function rotateMatrix(matrix: number[][]): number[][] {
  return matrix[0].map((_, colIndex) => matrix.map((row) => row[colIndex]).reverse());
}

export function flipMatrixHorizontally(matrix: number[][]): number[][] {
  return matrix.map((row) => [...row].reverse());
}

export function checkCollision(board: Board, piece: ActivePiece, nextPosition = piece.position): boolean {
  const { shape } = piece.tetromino;

  for (let row = 0; row < shape.length; row += 1) {
    for (let col = 0; col < shape[row].length; col += 1) {
      if (shape[row][col] === 0) {
        continue;
      }

      const boardRow = nextPosition.row + row;
      const boardCol = nextPosition.col + col;
      const isOutOfBounds =
        boardCol < 0 || boardCol >= BOARD_COLS || boardRow >= BOARD_ROWS || boardRow < 0;

      if (isOutOfBounds || board[boardRow][boardCol].filled) {
        return true;
      }
    }
  }

  return false;
}

export function mergePieceToBoard(board: Board, piece: ActivePiece): Board {
  const nextBoard = board.map((row) => row.map((cell) => ({ ...cell })));

  piece.tetromino.shape.forEach((shapeRow, rowIndex) => {
    shapeRow.forEach((value, colIndex) => {
      if (value === 0) {
        return;
      }

      const boardRow = piece.position.row + rowIndex;
      const boardCol = piece.position.col + colIndex;

      if (boardRow >= 0 && boardRow < BOARD_ROWS && boardCol >= 0 && boardCol < BOARD_COLS) {
        nextBoard[boardRow][boardCol] = {
          filled: true,
          color: ICE_CELL_COLOR
        };
      }
    });
  });

  return nextBoard;
}

function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => ({ ...cell })));
}

export function findFullRows(board: Board): number[] {
  return board.reduce<number[]>((completedRows, row, rowIndex) => {
    if (row.every((cell) => cell.filled)) {
      completedRows.push(rowIndex);
    }

    return completedRows;
  }, []);
}

export const getCompletedLineIndexes = findFullRows;

export function clearFullRow(board: Board, rowIndex: number): Board {
  const nextBoard = cloneBoard(board);
  nextBoard[rowIndex] = Array.from({ length: BOARD_COLS }, () => createEmptyCell());
  return nextBoard;
}

export function dropRowsAboveOneStep(board: Board, clearedRowIndex: number): { board: Board; movingCells: MovingCell[] } {
  const nextBoard = cloneBoard(board);
  const movingCells: MovingCell[] = [];

  for (let row = clearedRowIndex - 1; row >= 0; row -= 1) {
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const sourceCell = nextBoard[row][col];
      const targetCell = nextBoard[row + 1][col];

      if (!sourceCell.filled || targetCell.filled) {
        continue;
      }

      nextBoard[row + 1][col] = {
        filled: true,
        color: ICE_CELL_COLOR
      };
      nextBoard[row][col] = createEmptyCell();
      movingCells.push({
        from: { row, col },
        to: { row: row + 1, col }
      });
    }
  }

  return { board: nextBoard, movingCells };
}

export function dropFloatingCellsOneStep(board: Board): { board: Board; movingCells: MovingCell[] } {
  const nextBoard = cloneBoard(board);
  const movingCells: MovingCell[] = [];

  for (let row = BOARD_ROWS - 2; row >= 0; row -= 1) {
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const sourceCell = nextBoard[row][col];
      const targetCell = nextBoard[row + 1][col];

      if (!sourceCell.filled || targetCell.filled) {
        continue;
      }

      nextBoard[row + 1][col] = {
        filled: true,
        color: ICE_CELL_COLOR
      };
      nextBoard[row][col] = createEmptyCell();
      movingCells.push({
        from: { row, col },
        to: { row: row + 1, col }
      });
    }
  }

  return { board: nextBoard, movingCells };
}

export function processFullRowsStep(board: Board): BoardStepResult {
  const fullRows = findFullRows(board);

  if (fullRows.length > 0) {
    const rowToClear = Math.max(...fullRows);
    const clearedBoard = clearFullRow(board, rowToClear);
    const dropResult = dropRowsAboveOneStep(clearedBoard, rowToClear);

    return {
      board: dropResult.board,
      linesCleared: 1,
      clearedRowIndex: rowToClear,
      movingCells: dropResult.movingCells,
      didMove: dropResult.movingCells.length > 0
    };
  }

  return {
    board: cloneBoard(board),
    linesCleared: 0,
    clearedRowIndex: null,
    movingCells: [],
    didMove: false
  };
}

export function processBoardUntilStable(board: Board): ClearLinesResult & { movingCells: MovingCell[] } {
  let nextBoard = cloneBoard(board);
  let totalLinesCleared = 0;
  const allMovingCells: MovingCell[] = [];
  let allowPostClearFill = false;

  for (let step = 0; step < BOARD_ROWS * BOARD_ROWS; step += 1) {
    const fullRows = findFullRows(nextBoard);

    if (fullRows.length > 0) {
      const result = processFullRowsStep(nextBoard);

      nextBoard = result.board;
      totalLinesCleared += result.linesCleared;
      allMovingCells.push(...result.movingCells);
      allowPostClearFill = true;
      continue;
    }

    if (!allowPostClearFill) {
      break;
    }

    const dropResult = dropFloatingCellsOneStep(nextBoard);

    if (dropResult.movingCells.length === 0) {
      break;
    }

    nextBoard = dropResult.board;
    allMovingCells.push(...dropResult.movingCells);
  }

  return {
    board: nextBoard,
    linesCleared: totalLinesCleared,
    movingCells: allMovingCells
  };
}

export function clearCompletedLines(board: Board): ClearLinesResult {
  const result = processBoardUntilStable(board);

  return {
    board: result.board,
    linesCleared: result.linesCleared
  };
}

export function markCompletedLinesForClear(board: Board, completedLineIndexes: number[]): Board {
  const completedRows = new Set(completedLineIndexes);

  return board.map((row, rowIndex) =>
    row.map((cell) => {
      if (!completedRows.has(rowIndex)) {
        return { ...cell };
      }

      return {
        filled: true,
        color: CLEARING_CELL_COLOR
      };
    })
  );
}

export function movePieceLeft(board: Board, piece: ActivePiece): ActivePiece {
  const nextPosition: Position = { row: piece.position.row, col: piece.position.col - 1 };
  return checkCollision(board, piece, nextPosition) ? piece : { ...piece, position: nextPosition };
}

export function movePieceRight(board: Board, piece: ActivePiece): ActivePiece {
  const nextPosition: Position = { row: piece.position.row, col: piece.position.col + 1 };
  return checkCollision(board, piece, nextPosition) ? piece : { ...piece, position: nextPosition };
}

export function movePieceDown(board: Board, piece: ActivePiece): ActivePiece {
  const nextPosition: Position = { row: piece.position.row + 1, col: piece.position.col };
  return checkCollision(board, piece, nextPosition) ? piece : { ...piece, position: nextPosition };
}

export function rotatePiece(board: Board, piece: ActivePiece): ActivePiece {
  if (piece.tetromino.type === 'O') {
    return piece;
  }

  const rotatedPiece: ActivePiece = {
    ...piece,
    tetromino: {
      ...piece.tetromino,
      shape: rotateMatrix(piece.tetromino.shape)
    }
  };

  if (!checkCollision(board, rotatedPiece)) {
    return rotatedPiece;
  }

  // Small wall-kick attempts keep rotation usable near left and right edges.
  const kickOffsets = [-1, 1, -2, 2];
  for (const offset of kickOffsets) {
    const kickedPosition = {
      row: rotatedPiece.position.row,
      col: rotatedPiece.position.col + offset
    };

    if (!checkCollision(board, rotatedPiece, kickedPosition)) {
      return {
        ...rotatedPiece,
        position: kickedPosition
      };
    }
  }

  return piece;
}

export function spawnNewPiece(board: Board): { piece: ActivePiece; isGameOver: boolean } {
  const tetromino = getRandomTetromino();
  const startCol = Math.floor((BOARD_COLS - tetromino.shape[0].length) / 2);
  const piece: ActivePiece = {
    tetromino,
    position: {
      row: 0,
      col: startCol
    }
  };

  return {
    piece,
    isGameOver: checkCollision(board, piece)
  };
}

export function resetGame(): { board: Board; piece: ActivePiece } {
  const board = createEmptyBoard();
  const { piece } = spawnNewPiece(board);

  return {
    board,
    piece
  };
}

export function getScoreForClearedLines(linesCleared: number): number {
  return LINE_SCORE[linesCleared] ?? 0;
}

export function getLevelForScore(score: number): number {
  let level = 1;

  for (let index = 0; index < LEVEL_SCORE_TARGETS.length; index += 1) {
    if (score >= LEVEL_SCORE_TARGETS[index]) {
      level = index + 1;
    }
  }

  return level;
}

export function getNextLevelScore(score: number): number | null {
  const nextTarget = LEVEL_SCORE_TARGETS.find((target) => target > score);
  return nextTarget ?? null;
}

export function getDropInterval(level: number): number {
  return Math.max(MIN_DROP_INTERVAL_MS, BASE_DROP_INTERVAL_MS - (level - 1) * SPEED_STEP_MS);
}

export function getBoardWithActivePiece(board: Board, piece: ActivePiece | null): Board {
  const visibleBoard = board.map((row) => row.map((cell) => ({ ...cell })));

  if (!piece) {
    return visibleBoard;
  }

  piece.tetromino.shape.forEach((shapeRow, rowIndex) => {
    shapeRow.forEach((value, colIndex) => {
      if (value === 0) {
        return;
      }

      const boardRow = piece.position.row + rowIndex;
      const boardCol = piece.position.col + colIndex;

      if (boardRow >= 0 && boardRow < BOARD_ROWS && boardCol >= 0 && boardCol < BOARD_COLS) {
        visibleBoard[boardRow][boardCol] = {
          filled: true,
          color: ICE_CELL_COLOR
        };
      }
    });
  });

  return visibleBoard;
}
