import { useEffect, useRef, useState } from 'react'
import { Accidental, Annotation, Factory, Voice } from 'vexflow'
import { PitchFeedback, type ScoreLayout, type NotePosition } from './PitchFeedback'
import { useI18n } from '../i18n'

type Measure = { start: number; notes: string[]; width: number }

function layout(notes: string[], lyrics: string[], width: number) {
  const measures: Measure[] = []
  let index = 0
  let measure: Measure | undefined
  for (const note of notes) {
    if (note === '|') {
      measure = undefined
      continue
    }
    if (!measure || measure.notes.length === 4) {
      measure = { start: index, notes: [], width: 14 }
      measures.push(measure)
    }
    measure.notes.push(note)
    measure.width += Math.max(note.length > 2 ? 35 : 22, (lyrics[index]?.length ?? 0) * 9 + 6)
    index++
  }
  const lines: Measure[][] = [[]]
  let used = 68
  for (const m of measures) {
    if (used + m.width > width && lines[lines.length - 1].length) {
      lines.push([])
      used = 46
    }
    lines[lines.length - 1].push(m)
    used += m.width
  }
  return lines
}

function draw(container: HTMLDivElement, notes: string[], lyrics: string[]) {
  const width = container.clientWidth - 4
  if (width <= 0) return
  const positions: NotePosition[] = []
  const lines = layout(notes, lyrics, width)
  const top = notes.some((n) => /[78]$/.test(n)) ? 84 : notes.some((n) => /6$/.test(n)) ? 40 : 9
  const lineHeight =
    top + (notes.some((n) => /[12]$/.test(n)) ? 220 : notes.some((n) => /3$/.test(n)) ? 175 : 136)
  const scoreWidth =
    Math.max(width, ...lines.map((line, i) => line.reduce((sum, m) => sum + m.width, i ? 46 : 68))) + 4
  const factory = new Factory({
    renderer: { elementId: container.id, width: scoreWidth, height: lines.length * lineHeight },
  })
  const context = factory.getContext()
  lines.forEach((line, row) => {
    const prefix = row ? 46 : 68
    const total = line.reduce((sum, m) => sum + m.width, 0)
    const available = Math.max(width - prefix, total)
    let x = 1
    line.forEach((m, col) => {
      const size = (available * m.width) / total + (col ? 0 : prefix)
      const stave = factory.Stave({ x, y: row * lineHeight + top, width: size })
      x += size
      if (!col) stave.addClef('treble')
      if (!row && !col) stave.addTimeSignature('4/4')
      stave.setContext(context).draw()
      const ticks = m.notes.map((n, i) => {
        const tick = factory.StaveNote({ keys: [n[0] + '/' + n.slice(-1)], duration: 'q' })
        if (n.length === 3) tick.addModifier(new Accidental(n[1]), 0)
        const text = lyrics[m.start + i]
        if (text)
          tick.addModifier(
            factory.Annotation({
              text,
              font: { family: 'Arial', size: 12 },
              vJustify: Annotation.VerticalJustify.BOTTOM,
            }),
            0
          )
        return tick
      })
      const voice = factory.Voice({ time: '4/4' }).setMode(Voice.Mode.SOFT)
      voice.addTickables(ticks)
      factory
        .Formatter()
        .joinVoices([voice])
        .format([voice], Math.max(12, x - stave.getNoteStartX() - 12))
      voice.draw(context, stave)
      ticks.forEach((tick, i) =>
        positions.push({
          x: (tick.getNoteHeadBeginX() + tick.getNoteHeadEndX()) / 2,
          y: tick.getYs()[0],
          top: stave.getYForLine(0),
          spacing: stave.getSpacingBetweenLines(),
          written: m.notes[i],
        })
      )
    })
  })
  const svg = container.querySelector('svg')
  if (svg) return { svg, positions }
}

export function Score({
  notes,
  lyrics,
  beat,
  repeatBeat,
  sung,
}: {
  notes: string[]
  lyrics: string[]
  beat: number
  repeatBeat: number
  sung: string | null
}) {
  const [geometry, setGeometry] = useState<ScoreLayout>()
  const [scrollLeft, setScrollLeft] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const { t } = useI18n()
  useEffect(() => {
    const container = ref.current!
    container.scrollTo(0, 0)
    let width = -1
    const render = () => {
      if (width === container.clientWidth) return
      width = container.clientWidth
      container.replaceChildren()
      try {
        setGeometry(draw(container, notes, lyrics))
        setFailed(false)
      } catch {
        container.replaceChildren()
        setGeometry(undefined)
        setFailed(true)
      }
    }
    render()
    const observer = new ResizeObserver(render)
    observer.observe(container)
    return () => observer.disconnect()
  }, [notes, lyrics])
  useEffect(() => {
    const note = ref.current?.querySelectorAll('.vf-stavenote')[repeatBeat >= 0 ? repeatBeat : beat]
    if (!note) return
    if (beat >= 0) note.classList.add('sounding')
    note.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    return () => note.classList.remove('sounding')
  }, [beat, repeatBeat, geometry])
  return (
    <>
      <div
        ref={ref}
        onScroll={(e) => setScrollLeft(e.currentTarget.scrollLeft)}
        id="score"
        className="staff"
        role="img"
        aria-label={notes.join(' ') + ' ' + lyrics.join(' ')}
      />
      {geometry && repeatBeat >= 0 && (
        <PitchFeedback layout={geometry} beat={repeatBeat} sung={sung} scrollLeft={scrollLeft} />
      )}
      {failed && <p role="alert">{t('error.render.fallback')}</p>}
    </>
  )
}
