import { memo, useLayoutEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n'
import { noteLabel, pitch } from '../lib/music'
import { staffLine } from './PitchFeedback'

type Beat = { written: string; sung: string[] }
type Attempt = { number: number; exercise: string; piece: number; beats: Beat[] }

export function usePitchHistory() {
  const [attempts, setAttempts] = useState<Attempt[]>([])

  function start(exercise: string, piece: number, pitches: string[]) {
    const beats: Beat[] = pitches.map((written) => ({ written, sung: [] }))
    setAttempts((previous) => [{ exercise, piece, number: previous.length + 1, beats }, ...previous])
    let lastBeat = -1
    let lastNote = ''
    let matched = false
    return (beat: number, note: string) => {
      if (!beats[beat] || (beat === lastBeat && (matched || note === lastNote))) return
      matched = pitch(note) === pitch(beats[beat].written)
      const match = matched
      lastBeat = beat
      lastNote = note
      setAttempts(([current, ...earlier]) => {
        const updated = current.beats.slice()
        const target = updated[beat]
        updated[beat] = { ...target, sung: match ? [note] : [...target.sung, note] }
        return [{ ...current, beats: updated }, ...earlier]
      })
    }
  }

  return { attempts, start, clear: () => setAttempts([]) }
}

const clefWidth = 36
const columnWidth = 36
const spacing = 10

// Keep a target and its responses together when wrapping onto another staff.
function wrap(beats: Beat[], width: number) {
  const rows: Beat[][] = []
  let used = clefWidth
  for (const beat of beats) {
    const size = columnWidth * (1 + Math.max(1, beat.sung.length))
    if (!rows.length || used + size > width) {
      rows.push([])
      used = clefWidth
    }
    rows[rows.length - 1].push(beat)
    used += size
  }
  return rows
}

function HistoryNote({
  note,
  target,
  x,
  top,
  baseline,
}: {
  note: string
  target?: string
  x: number
  top: number
  baseline: number
}) {
  const delta = target ? pitch(note) - pitch(target) : 0
  const displayed = target && !delta ? target : note
  const line = staffLine(displayed)
  const y = top + spacing * line
  const ledgers = []
  for (let i = -1; i >= line; i--) ledgers.push(i)
  for (let i = 5; i <= line; i++) ledgers.push(i)
  const result = !target ? 'written' : delta ? 'different' : 'matched'
  const symbol = !target ? '' : delta === 0 ? '✓' : delta > 0 ? '↑' : '↓'
  return (
    <g className={`history-note ${result}`} transform={`translate(${x} 0)`}>
      <g transform={`translate(0 ${y})`}>
        {ledgers.map((i) => (
          <path key={i} d={`M-10 ${(i - line) * spacing}h20`} stroke="currentColor" />
        ))}
        {displayed.length === 3 && (
          <text x="-13" y="6" fontSize="18">
            {displayed[1] === '#' ? '♯' : '♭'}
          </text>
        )}
        <ellipse rx="6.5" ry="4.7" transform="rotate(-20)" />
        <path d={line >= 2 ? 'M6 0v-29' : 'M-6 0v29'} stroke="currentColor" strokeWidth="1.5" />
      </g>
      <text className="history-caption" y={baseline}>
        {symbol}
        {noteLabel(displayed)}
      </text>
    </g>
  )
}

function HistoryStaff({ beats, width }: { beats: Beat[]; width: number }) {
  const notes = beats.flatMap((beat) => [beat.written, ...beat.sung])
  const lines = notes.map(staffLine)
  const top = 23 + Math.max(0, -Math.min(...lines)) * spacing
  const baseline = top + Math.max(4, ...lines) * spacing + 32
  const columns = beats.reduce((n, beat) => n + 1 + Math.max(1, beat.sung.length), 0)
  const step = Math.max(columnWidth, Math.min(54, (width - clefWidth) / columns))
  const end = clefWidth + columns * step
  let offset = clefWidth
  return (
    <div className="history-line">
      <svg
        width={end}
        height={baseline + 8}
        role="img"
        aria-label={beats.map((b) => [noteLabel(b.written), ...b.sung.map(noteLabel)].join(' → ')).join(', ')}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M0 ${top + i * spacing}H${end}`} stroke="#9e9ca9" />
        ))}
        <text x="5" y={top + 30} fontFamily="Bravura" fontSize="40">
          {'\uE050'}
        </text>
        {beats.map((beat, i) => {
          const start = offset
          offset += step * (1 + Math.max(1, beat.sung.length))
          return (
            <g key={i}>
              {i > 0 && <path d={`M${start} ${top}v40`} stroke="#ceccd7" strokeDasharray="3 2" />}
              <HistoryNote note={beat.written} x={start + step / 2} top={top} baseline={baseline} />
              {beat.sung.map((note, j) => (
                <HistoryNote
                  key={j}
                  target={beat.written}
                  note={note}
                  x={start + (j + 1.5) * step}
                  top={top}
                  baseline={baseline}
                />
              ))}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

const AttemptStaff = memo(function AttemptStaff({
  attempt,
  width,
  active,
}: {
  attempt: Attempt
  width: number
  active: boolean
}) {
  const { t } = useI18n()
  return (
    <section className="history-attempt">
      <div className="row wrap">
        <h3>
          {attempt.exercise} · {t('piece.title', { id: attempt.piece })}
        </h3>
        <span>{t('attempt', { number: attempt.number })}</span>
      </div>
      {!active && !attempt.beats.some((beat) => beat.sung.length) && <p>{t('noPitch')}</p>}
      {wrap(attempt.beats, width).map((beats, i) => (
        <HistoryStaff key={i} beats={beats} width={width} />
      ))}
    </section>
  )
})

export function PitchHistory({
  attempts,
  clear,
  repeating,
}: {
  attempts: Attempt[]
  clear: () => void
  repeating: boolean
}) {
  const { t } = useI18n()
  const ref = useRef<HTMLElement>(null)
  const [width, setWidth] = useState(0)
  const visible = attempts.length > 0
  useLayoutEffect(() => {
    const section = ref.current
    if (!section) return
    const resize = () => setWidth(section.clientWidth)
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(section)
    return () => observer.disconnect()
  }, [visible])
  if (!visible) return null
  return (
    <section className="pitch-history" ref={ref} aria-labelledby="history-heading">
      <div className="row wrap">
        <h2 id="history-heading">{t('singingHistory')}</h2>
        <button className="link" disabled={repeating} onClick={clear}>
          {t('clearHistory')}
        </button>
      </div>
      <div className="history-legend pair wrap">
        <span className="written">● {t('targetNote')}</span>
        <span className="matched">✓ {t('matched')}</span>
        <span className="different">↑↓ {t('different')}</span>
      </div>
      {width > 0 &&
        attempts.map((attempt, i) => (
          <AttemptStaff key={attempt.number} attempt={attempt} width={width} active={i === 0 && repeating} />
        ))}
    </section>
  )
}
