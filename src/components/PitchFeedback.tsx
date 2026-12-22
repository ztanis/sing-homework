import { createPortal } from 'react-dom'
import { MicrophoneIcon } from '@heroicons/react/24/outline'
import { noteLabel, pitch } from '../lib/music'
import { useI18n } from '../i18n'

export type NotePosition = {
  x: number
  y: number
  top: number
  spacing: number
  written: string
}

export type ScoreLayout = { svg: SVGSVGElement; positions: NotePosition[] }

// Treble clef, measured down from F5. Accidentals do not affect staff height.
export function staffLine(note: string) {
  const octave = Number(note.slice(-1))
  return ((5 - octave) * 7 + 3 - 'cdefgab'.indexOf(note[0])) / 2
}

function SungNote({ x, top, spacing, note }: { x: number; top: number; spacing: number; note: string }) {
  const line = staffLine(note)
  const y = top + line * spacing
  const ledgers = []
  for (let i = -1; i >= line; i--) ledgers.push(i)
  for (let i = 5; i <= line; i++) ledgers.push(i)
  return (
    <g className="sung-note" transform={`translate(${x} ${y})`}>
      {ledgers.map((i) => (
        <path key={i} d={`M-10 ${(i - line) * spacing}h20`} stroke="currentColor" />
      ))}
      {note.includes('#') && (
        <text x="-18" y="6" fill="currentColor" stroke="none" fontSize="18">
          ♯
        </text>
      )}
      <ellipse rx="6" ry="4.3" transform="rotate(-20)" fill="white" stroke="currentColor" strokeWidth="2.6" />
    </g>
  )
}

export function PitchFeedback({
  layout,
  beat,
  sung,
  scrollLeft,
}: {
  layout: ScoreLayout
  beat: number
  sung: string | null
  scrollLeft: number
}) {
  const { t } = useI18n()
  const { positions, svg } = layout
  const anchor = positions[beat]
  if (!anchor) return null
  const { x, y, written, top, spacing } = anchor
  const pointerY = Math.max(2, Math.min(top - 22, y - 20))
  const matches = sung !== null && pitch(sung) === pitch(written)
  const next = positions[beat + 1]
  const rightEdge = next?.top === top ? next.x - (next.written.length === 3 ? 18 : 8) : svg.clientWidth
  const markerX = x + (sung?.includes('#') ? 28 : 18)
  const line = sung ? staffLine(sung) : 0
  // Leave the lyrics, adjacent accidentals and surrounding systems unobstructed.
  const compact = sung && !matches && (markerX + 10 > rightEdge || line < -3 || line > 6)
  const miniTop = 12 + Math.max(0, -line) * 7
  const miniHeight = miniTop + Math.max(4, line) * 7 + 12
  const miniX = Math.max(
    22,
    Math.min(x - scrollLeft, (svg.parentElement?.clientWidth ?? svg.clientWidth) - 14)
  )
  return (
    <>
      {createPortal(
        <g className="pitch-overlay" aria-hidden="true">
          <path d={`M${x - 5} ${pointerY}h10l-5 7z`} fill="currentColor" stroke="none" />
          {matches && (
            <g className="pitch-match" transform={`translate(${x} ${y})`}>
              <ellipse rx="6.5" ry="5" transform="rotate(-20)" fill="currentColor" />
              <circle r="10" stroke="currentColor" strokeWidth="2" fill="none" />
            </g>
          )}
          {sung && !matches && !compact && <SungNote x={markerX} top={top} spacing={spacing} note={sung} />}
        </g>,
        svg
      )}
      <div className="pitch-feedback">
        {compact && (
          <svg className="sung-staff" height={miniHeight} width="100%" aria-label={t('youSang')} role="img">
            {[0, 1, 2, 3, 4].map((i) => (
              <line key={i} x1={0} x2="100%" y1={miniTop + i * 7} y2={miniTop + i * 7} stroke="#aaa8b6" />
            ))}
            <SungNote x={miniX} top={miniTop} spacing={7} note={sung} />
          </svg>
        )}
        <div className="pitch-label" role="status">
          <MicrophoneIcon aria-hidden="true" />
          {!sung
            ? t('listening')
            : matches
            ? t('pitchMatch', { note: noteLabel(written) })
            : t('pitchDifference', { sung: noteLabel(sung), written: noteLabel(written) })}
        </div>
      </div>
    </>
  )
}
