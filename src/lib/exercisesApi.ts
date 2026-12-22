import type { Exercise, Piece } from '../types/exercise';
import { formatSupabaseError } from './errors';
import { supabase } from './supabase';

type ExerciseRow = {
  id: string;
  share_id: string;
  name: string;
  description: string | null;
  variants: string[] | Pick<Exercise, 'variations' | 'defaultVariationId'> | null;
  pieces: Piece[];
  created_at: string;
  updated_at: string;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(id: string): boolean {
  return UUID_RE.test(id);
}

function throwIfError(error: unknown): asserts error is null {
  if (error) throw new Error(formatSupabaseError(error));
}

function rowToExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    shareId: row.share_id,
    name: row.name,
    description: row.description ?? undefined,
    ...decodeVariants(row.variants),
    pieces: Array.isArray(row.pieces) ? row.pieces : [],
    createdAt: new Date(row.created_at).getTime(),
    source: 'cloud',
  };
}

export async function fetchUserExercises(): Promise<Exercise[]> {
  if (!supabase) throw new Error('Supabase is not configured');

  const { data, error } = await supabase
    .from('exercises')
    .select('id, share_id, name, description, variants, pieces, created_at, updated_at')
    .order('updated_at', { ascending: false });

  throwIfError(error);
  return (data as ExerciseRow[]).map(rowToExercise);
}

export async function upsertUserExercise(userId: string, exercise: Exercise): Promise<Exercise> {
  if (!supabase) throw new Error('Supabase is not configured');

  const payload = {
    name: exercise.name,
    description: exercise.description ?? null,
    variants: exercise.variations
      ? { variations: exercise.variations, defaultVariationId: exercise.defaultVariationId }
      : exercise.variants ?? null,
    pieces: exercise.pieces,
    updated_at: new Date().toISOString(),
    user_id: userId,
  };

  if (isUuid(exercise.id) && exercise.source === 'cloud') {
    const { data, error } = await supabase
      .from('exercises')
      .update(payload)
      .eq('id', exercise.id)
      .select('id, share_id, name, description, variants, pieces, created_at, updated_at')
      .maybeSingle();

    throwIfError(error);
    if (!data) {
      throw new Error('Update returned no row. Check that the exercise exists and RLS allows SELECT.');
    }
    return rowToExercise(data as ExerciseRow);
  }

  const { data, error } = await supabase
    .from('exercises')
    .insert(payload)
    .select('id, share_id, name, description, variants, pieces, created_at, updated_at')
    .maybeSingle();

  throwIfError(error);
  if (!data) {
    throw new Error(
      'Insert returned no row. Re-run supabase/schema.sql and confirm RLS SELECT policy exists.',
    );
  }
  return rowToExercise(data as ExerciseRow);
}

export async function deleteUserExercise(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured');
  if (!isUuid(id)) return;

  const { error } = await supabase.from('exercises').delete().eq('id', id);
  throwIfError(error);
}

export async function fetchSharedExercise(linkId: string): Promise<Exercise> {
  if (!supabase || !isUuid(linkId)) throw new Error('Invalid practice link');
  const { data, error } = await supabase.rpc('shared_exercise', { link_id: linkId }).single();
  throwIfError(error);
  const row = data as Pick<ExerciseRow, 'name' | 'description' | 'variants' | 'pieces'>;
  return {
    id: 'shared:' + linkId,
    shareId: linkId,
    source: 'cloud',
    name: row.name,
    description: row.description ?? undefined,
    ...decodeVariants(row.variants),
    pieces: row.pieces,
    createdAt: Date.now(),
  };
}

// Keep the existing JSONB column and RPC compatible with legacy string arrays.
export function decodeVariants(value: ExerciseRow['variants']) {
  return Array.isArray(value)
    ? { variants: value }
    : { variations: value?.variations, defaultVariationId: value?.defaultVariationId };
}
