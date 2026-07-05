import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import {
  BOARD_BORDER_COLOR,
  BOARD_COLS,
  BOARD_ROWS,
  CLEARING_CELL_COLOR,
  EMPTY_CELL_COLOR
} from '../constants/tetrominoes';
import { Board } from '../types/tetris';

type GameBoardProps = {
  board: Board;
};

export function GameBoard({ board }: GameBoardProps): React.JSX.Element {
  const { width, height } = useWindowDimensions();
  const boardMaxWidth = Math.min(width, 520);
  const boardMaxHeight = Math.min(Math.max(height - 258, 340), 820);
  const cellSize = Math.floor(Math.min(boardMaxWidth / BOARD_COLS, boardMaxHeight / BOARD_ROWS));

  return (
    <View
      style={[
        styles.board,
        {
          width: cellSize * BOARD_COLS,
          height: cellSize * BOARD_ROWS
        }
      ]}
    >
      {board.map((row, rowIndex) => (
        <View key={`row-${rowIndex}`} style={styles.row}>
          {row.map((cell, colIndex) => (
            <View
              key={`cell-${rowIndex}-${colIndex}`}
              style={[
                styles.cell,
                cell.filled ? styles.filledCell : null,
                cell.color === CLEARING_CELL_COLOR ? styles.clearingCell : null,
                {
                  width: cellSize,
                  height: cellSize,
                  backgroundColor: cell.filled ? cell.color : EMPTY_CELL_COLOR
                }
              ]}
            >
              {cell.filled && cell.color !== CLEARING_CELL_COLOR ? (
                <>
                  <View style={styles.iceTop} />
                  <View style={styles.iceGlow} />
                  <View style={styles.iceShade} />
                  <Text
                    adjustsFontSizeToFit
                    minimumFontScale={0.65}
                    numberOfLines={1}
                    style={[styles.snowflake, { fontSize: Math.max(10, cellSize * 0.48) }]}
                  >
                    *
                  </Text>
                </>
              ) : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    alignSelf: 'center',
    backgroundColor: BOARD_BORDER_COLOR,
    borderColor: BOARD_BORDER_COLOR,
    borderRadius: 6,
    borderWidth: 2,
    overflow: 'hidden'
  },
  row: {
    flexDirection: 'row'
  },
  cell: {
    borderColor: '#203146',
    borderRadius: 2,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden'
  },
  filledCell: {
    borderColor: '#D8FBFF',
    borderWidth: 1
  },
  clearingCell: {
    borderColor: '#FFB0A8',
    borderWidth: 1
  },
  iceTop: {
    backgroundColor: 'rgba(234, 255, 255, 0.48)',
    height: '24%',
    left: 1,
    position: 'absolute',
    right: 1,
    top: 1
  },
  iceGlow: {
    backgroundColor: 'rgba(141, 232, 255, 0.35)',
    bottom: '25%',
    left: 2,
    position: 'absolute',
    right: 2,
    top: '34%'
  },
  iceShade: {
    backgroundColor: 'rgba(14, 93, 130, 0.28)',
    bottom: 1,
    height: '24%',
    left: 1,
    position: 'absolute',
    right: 1
  },
  snowflake: {
    color: '#F5FEFF',
    fontWeight: '900',
    includeFontPadding: false,
    left: 0,
    letterSpacing: 0,
    lineHeight: 18,
    position: 'absolute',
    right: 0,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 72, 111, 0.45)',
    textShadowOffset: { height: 1, width: 0 },
    textShadowRadius: 1,
    top: '24%'
  }
});
