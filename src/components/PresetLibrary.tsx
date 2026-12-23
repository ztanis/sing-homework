import { selected } from '../lib/variations'
import type { Exercise } from '../types/exercise'
import { useCopy } from './Variations'

// Each step suggests one sound without changing the preset's saved default.
const warmUp = [
  ['preset:1-2-3-2-1', 'hum'],
  ['preset:sirens', 'legacy-0'],
  ['preset:repeated-notes', 'ma'],
  ['preset:1-2-3-4-5-4-3-2-1', 'original'],
  ['preset:1-3-5-3-1', 'legacy-0'],
  ['preset:descending-steps', 'solfege'],
] as const

export function PresetLibrary({
  presets,
  current,
  choose,
}: {
  presets: Exercise[]
  current: string
  choose: (exercise: Exercise, variation: string) => void
}) {
  const c = useCopy()
  const more = presets.filter((e) => !warmUp.some(([id]) => id === e.id))
  function row(e: Exercise, variation?: string) {
    const sound = selected(e, variation)
    return (
      <li key={e.id} className="row entry">
        <button aria-current={e.id === current || undefined} onClick={() => choose(e, sound.id)}>
          {e.name}
          {variation && <span>{sound.name}</span>}
        </button>
      </li>
    )
  }
  return (
    <section>
      <h3 className="px-1 py-2">{c('Daily warm-up', 'Щоденна розспівка')}</h3>
      <ol>
        {warmUp.map(([id, variation]) => {
          const exercise = presets.find((e) => e.id === id)
          return exercise && row(exercise, variation)
        })}
      </ol>
      <details open={more.some((e) => e.id === current)}>
        <summary className="link cursor-pointer px-1 py-3 text-sm font-medium">
          {c('More exercises', 'Інші вправи')}
        </summary>
        <ul>{more.map((e) => row(e))}</ul>
      </details>
    </section>
  )
}
