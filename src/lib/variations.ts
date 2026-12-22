import type { Exercise, Variation } from '../types/exercise'

export function choices(e: Partial<Exercise>): Variation[] {
  if (e.variations) return e.variations
  const result: Variation[] = [{ id: 'original', name: 'Original lyrics', mode: 'original' }]
  if (Array.isArray(e.variants))
    e.variants.forEach((text, i) => {
      if (typeof text !== 'string') return
      const base = text.trim() || 'No syllables'
      let name = base
      for (let n = 2; result.some((v) => v.name.toLowerCase() === name.toLowerCase()); n++)
        name = base + ' ' + n
      result.push({ id: 'legacy-' + i, name, mode: text.trim() ? 'custom' : 'silent', text })
    })
  return result
}
export function validate(e: Partial<Exercise>) {
  if (e.variations === undefined && e.defaultVariationId === undefined) return
  const vs = e.variations
  if (
    !Array.isArray(vs) ||
    !vs.some((v) => v?.id === e.defaultVariationId) ||
    vs.some(
      (v, i) =>
        !v ||
        typeof v.id !== 'string' ||
        !v.id.trim() ||
        typeof v.name !== 'string' ||
        !v.name.trim() ||
        !['original', 'custom', 'silent'].includes(v.mode) ||
        (v.description !== undefined && typeof v.description !== 'string') ||
        (v.mode === 'custom' && (typeof v.text !== 'string' || !v.text.trim())) ||
        vs
          .slice(0, i)
          .some(
            (other) => other.id === v.id || other.name.trim().toLowerCase() === v.name.trim().toLowerCase()
          )
    )
  )
    throw new Error('Invalid variations')
}
export function syllables(v: Variation) {
  return v.mode === 'original' ? undefined : v.mode === 'silent' ? '' : v.text
}
export function selected(e: Exercise, id?: string) {
  const vs = choices(e)
  return vs.find((v) => v.id === id) ?? vs.find((v) => v.id === e.defaultVariationId) ?? vs[0]
}
export function label(v: Variation, t: (key: string) => string) {
  if (v.name === 'Original lyrics') return t('original')
  if (v.name === 'lipsroll') return t('lipRoll')
  return v.name
}
