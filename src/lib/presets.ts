import ukrainian from '../exercises/presets.uk.json'
import type { Locale } from '../i18n'
import type { Exercise } from '../types/exercise'
import { content, normalize } from './music'
import { choices } from './variations'

type PresetText = {
  extraLyrics?: Record<string, { name: string; description: string; text: string }>
  name: string
  description: string
  variations: Record<string, { name: string; description: string; text?: string }>
}

const translations: Record<string, PresetText> = ukrainian
const files = import.meta.glob<Partial<Exercise>>('../exercises/presets/*.json', {
  eager: true,
  import: 'default',
})
const catalog = new Map<string, Record<Locale, Exercise>>()
for (const [path, raw] of Object.entries(files)) {
  const slug = path.split('/').pop()!.slice(0, -5)
  const en = normalize({ ...raw, id: 'preset:' + slug, createdAt: 0 }, '')
  const copy = translations[slug]
  const uk = {
    ...en,
    name: copy.name,
    description: copy.description,
    variations: [
      ...choices(en).map((v) => ({ ...v, ...copy.variations[v.id] })),
      ...Object.entries(copy.extraLyrics ?? {}).map(([id, lyrics]) => ({
        id, mode: 'custom' as const, ...lyrics,
      })),
    ],
  }
  catalog.set(en.id, { en, uk })
}

export function presetsFor(locale: Locale) {
  return Array.from(catalog.values(), (pair) => pair[locale]).sort((a, b) =>
    a.name.localeCompare(b.name, locale)
  )
}

export function presetNames(e: Exercise) {
  const pair = catalog.get(e.id)
  return pair ? [pair.en.name, pair.uk.name, e.id.slice(7)] : [e.name]
}

export function localizePreset(e: Exercise, locale: Locale) {
  const pair = catalog.get(e.id)
  if (!pair) return e
  // A modified preset is a draft. Keep its text intact until saved or discarded.
  if (e === pair.en || e === pair.uk) return pair[locale]
  const current = content(e)
  return current === content(pair.en) || current === content(pair.uk) ? pair[locale] : e
}
