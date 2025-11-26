export type GridType = '4x4' | '3x3' | '2x2' | '3x1' | '1x3' | '2x1' | '1x2';

export interface SlicingResult {
  id: string;
  timestamp: number;
  originalImage: string;
  gridType: GridType;
  slices: string[]; // Array of base64 data URLs
}

export interface AIAnalysisResult {
  recommendedGrid: GridType;
  reason: string;
}

export const GRID_OPTIONS: { type: GridType; label: string; rows: number; cols: number }[] = [
  { type: '4x4', label: '十六宫格 (4x4)', rows: 4, cols: 4 },
  { type: '3x3', label: '九宫格 (3x3)', rows: 3, cols: 3 },
  { type: '2x2', label: '四宫格 (2x2)', rows: 2, cols: 2 },
  { type: '3x1', label: '全景长图 (3x1)', rows: 1, cols: 3 }, // 1 row, 3 cols (horizontal panorama)
  { type: '1x3', label: '长条图 (1x3)', rows: 3, cols: 1 }, // 3 rows, 1 col (vertical strip)
  { type: '2x1', label: '双联横版 (2x1)', rows: 1, cols: 2 },
  { type: '1x2', label: '双联竖版 (1x2)', rows: 2, cols: 1 },
];