import { BOARD_COLS, BOARD_ROWS, ICE_CELL_COLOR } from '../constants/tetrominoes';
import { Board, Cell } from '../types/tetris';
import {
  clearFullRow,
  createEmptyBoard,
  dropFloatingCellsOneStep,
  dropRowsAboveOneStep,
  findFullRows,
  processBoardUntilStable,
  processFullRowsStep
} from './tetrisLogic';

function filledCell(): Cell {
  return {
    filled: true,
    color: ICE_CELL_COLOR
  };
}

function fillRow(board: Board, rowIndex: number): void {
  board[rowIndex] = Array.from({ length: BOARD_COLS }, () => filledCell());
}

function setCell(board: Board, row: number, col: number): void {
  board[row][col] = filledCell();
}

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

export function runTetrisLogicTestCases(): void {
  const case1 = createEmptyBoard();
  fillRow(case1, 17);
  setCell(case1, 18, 0);
  setCell(case1, 19, 1);
  const case1Cleared = clearFullRow(case1, 17);
  assert(case1Cleared[18][0].filled, 'Case 1: row below cleared row must remain unchanged');
  assert(case1Cleared[19][1].filled, 'Case 1: lower rows must remain unchanged');
  assert(!case1Cleared[17].some((cell) => cell.filled), 'Case 1: full row must be cleared');

  const case2 = createEmptyBoard();
  fillRow(case2, 17);
  setCell(case2, 15, 2);
  const case2Dropped = dropRowsAboveOneStep(clearFullRow(case2, 17), 17).board;
  assert(!case2Dropped[15][2].filled, 'Case 2: source cell should move down one row');
  assert(case2Dropped[16][2].filled, 'Case 2: row above should fall exactly one step');

  const case3 = createEmptyBoard();
  setCell(case3, 10, 4);
  const case3Step1 = dropFloatingCellsOneStep(case3).board;
  assert(!case3Step1[10][4].filled, 'Case 3: floating source moves on first step');
  assert(case3Step1[11][4].filled, 'Case 3: floating cell falls only one row per step');
  const case3Step2 = dropFloatingCellsOneStep(case3Step1).board;
  assert(case3Step2[12][4].filled, 'Case 3: floating cell can continue on the next step');

  const case4 = createEmptyBoard();
  fillRow(case4, 19);
  fillRow(case4, 18);
  const case4Stable = processBoardUntilStable(case4);
  assert(case4Stable.linesCleared >= 2, 'Case 4: a full row created by a one-step fall should be cleared next');

  const case5 = createEmptyBoard();
  fillRow(case5, 16);
  fillRow(case5, 18);
  setCell(case5, 15, 0);
  setCell(case5, 17, 1);
  const case5Step = processFullRowsStep(case5);
  assert(case5Step.linesCleared === 1, 'Case 5: processFullRowsStep clears one row at a time');
  assert(findFullRows(case5Step.board).length >= 1, 'Case 5: remaining full rows are preserved for later steps');
  const case5NoAutoDrop = processFullRowsStep(case3Step2);
  assert(!case5NoAutoDrop.didMove, 'Case 5: processFullRowsStep must not auto-drop floating cells without a full row');

  assert(BOARD_ROWS === case5Step.board.length, 'All cases: board row count stays stable');
  assert(case5Step.board.every((row) => row.length === BOARD_COLS), 'All cases: board column count stays stable');
}
