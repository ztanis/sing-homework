import { choices, validate } from './variations'
import type { Exercise, Piece } from '../types/exercise'

const names = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b']
const notePattern = /^[a-g][b#]?[2-7]?$/

export function pitch(note: string) {
  const offset = note[1] === '#' ? 1 : note[1] === 'b' ? -1 : 0
  return Number(note.slice(-1)) * 12 + names.indexOf(note[0]) + offset
}

export function pitchName(n: number) {
  return names[((n % 12) + 12) % 12] + Math.floor(n / 12)
}

export function transpose(note: string, steps: number) {
  if (!steps || note === '|') return note
  return pitchName(pitch(note) + steps)
}

export function readPiece(piece: Piece, steps = 0, variant?: string) {
  const tokens = piece.noteInput.trim().split(/\s+/).filter(Boolean)
  const invalid = tokens.findIndex((n) => n !== '|' && !notePattern.test(n))
  const notes =
    invalid >= 0 ? [] : tokens.map((n) => (n === '|' ? n : transpose(/\d$/.test(n) ? n : n + '4', steps)))
  const pitches = notes.filter((n) => n !== '|')
  const lyrics = (variant ?? piece.lyricsInput)
    .trim()
    .split(/\s+/)
    .filter((s) => s !== '|')
  return { notes, pitches, lyrics, invalid, token: tokens[invalid] }
}

export function noteLabel(n: string) {
  return n[0].toUpperCase() + n.slice(1).replace('#', '♯').replace('b', '♭')
}

export function range(pitches: string[]) {
  if (!pitches.length) return '—'
  const sorted = [...pitches].sort((a, b) => pitch(a) - pitch(b))
  return [...new Set([noteLabel(sorted[0]), noteLabel(sorted[sorted.length - 1])])].join(' – ')
}

export function blankPiece(id = 1): Piece {
  return { id, noteInput: '', lyricsInput: '' }
}

function tokens(value: unknown, legacy: unknown, notes = false) {
  if (typeof value === 'string') return value
  if (!Array.isArray(legacy)) return ''
  return legacy
    .filter((s) => typeof s === 'string')
    .map((s) => (notes ? s.toLowerCase().replace(/[/ ]([2-7])$/, '$1') : s))
    .join(' ')
}

export function normalize(raw: Partial<Exercise>, fallback: string): Exercise {
  validate(raw)
  const variations = choices(raw)
  const description = Array.isArray(raw.description) ? raw.description.join('\n') : raw.description
  const pieces = Array.isArray(raw.pieces)
    ? raw.pieces.map((p: Piece & { notes?: unknown; lyrics?: unknown }, index) => ({
        id: Number.isSafeInteger(p?.id) ? p.id : index + 1,
        noteInput: tokens(p?.noteInput, p?.notes, true),
        lyricsInput: tokens(p?.lyricsInput, p?.lyrics),
      }))
    : []
  return {
    shareId: raw.source === 'cloud' ? raw.shareId : undefined,
    id: raw.id || Date.now().toString(),
    name: typeof raw.name === 'string' ? raw.name : fallback,
    description: typeof description === 'string' ? description : undefined,
    variations,
    defaultVariationId: raw.defaultVariationId ?? variations[0].id,
    pieces: pieces.length ? pieces : [blankPiece()],
    createdAt: raw.createdAt ?? Date.now(),
    source: raw.id?.startsWith('preset:') ? 'preset' : raw.source ?? 'memory',
  }
}

const files = import.meta.glob<Partial<Exercise>>('../exercises/presets/*.json', {
  eager: true,
  import: 'default',
})
export const presets = Object.entries(files)
  .map(([path, raw]) =>
    normalize({ ...raw, id: 'preset:' + path.split('/').pop()!.slice(0, -5), createdAt: 0 }, '')
  )
  .sort((a, b) => a.name.localeCompare(b.name))

export function content({ name, description, variations, defaultVariationId, pieces }: Exercise) {
  return JSON.stringify(
    {
      name,
      description,
      variations,
      defaultVariationId,
      pieces: pieces.map(({ noteInput, lyricsInput }) => ({ noteInput, lyricsInput })),
    },
    null,
    2
  )
}

export function download(exercise: Exercise) {
  const blob = new Blob([content(exercise)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = (exercise.name.replace(/[^\p{L}\d_-]+/gu, '-').slice(0, 60) || 'exercise') + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
