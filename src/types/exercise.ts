export type ExerciseSource = 'preset' | 'memory' | 'cloud';

export interface Piece {
  id: number;
  noteInput: string;
  lyricsInput: string;
}

export interface Exercise {
  id: string;
  name: string;
  description?: string;
  variants?: string[];
  pieces: Piece[];
  createdAt: number;
  shareId?: string;
  source?: ExerciseSource;
}
