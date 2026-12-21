export function formatSupabaseError(err: unknown): string {
  if (!err) return 'Unknown error';
  if (typeof err === 'string') return err;

  if (typeof err === 'object') {
    const e = err as {
      message?: unknown;
      details?: unknown;
      hint?: unknown;
      code?: unknown;
    };
    const parts = [
      typeof e.message === 'string' ? e.message : null,
      typeof e.details === 'string' && e.details && e.details !== e.message ? e.details : null,
      typeof e.hint === 'string' && e.hint ? `Hint: ${e.hint}` : null,
      typeof e.code === 'string' && e.code ? `(${e.code})` : null,
    ].filter(Boolean);

    if (parts.length > 0) return parts.join(' — ');
  }

  if (err instanceof Error && err.message) return err.message;

  try {
    return JSON.stringify(err);
  } catch {
    return 'Unknown error';
  }
}
