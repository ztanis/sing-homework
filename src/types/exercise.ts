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
  variations?: Variation[];
  defaultVariationId?: string;
  variants?: string[];
  pieces: Piece[];
  createdAt: number;
  shareId?: string;
  source?: ExerciseSource;
}

export interface Variation {
  id: string;
  name: string;
  description?: string;
  mode: 'original' | 'custom' | 'silent';
  text?: string;
}
