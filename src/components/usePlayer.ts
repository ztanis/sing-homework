import { useEffect, useRef, useState } from 'react'
import * as Tone from 'tone'

export const beatDuration = (speed: number) => 0.6 / speed

export function usePlayer() {
  const sampler = useRef<Tone.Sampler>()
  const session = useRef(0)
  const [attempt, retry] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [playing, setPlaying] = useState(false)
  const [repeating, setRepeating] = useState(false)
  const [beat, setBeat] = useState(-1)

  useEffect(() => {
    let active = true
    setStatus('loading')
    const piano = new Tone.Sampler({
      urls: { C4: 'C4.mp3', 'D#4': 'Ds4.mp3', 'F#4': 'Fs4.mp3', A4: 'A4.mp3' },
      baseUrl: 'https://tonejs.github.io/audio/salamander/',
      release: 0.4,
      onload: () => {
        if (active) setStatus('ready')
      },
      onerror: () => {
        if (active) setStatus('error')
      },
    }).toDestination()
    sampler.current = piano
    return () => {
      active = false
      session.current++
      Tone.getTransport().stop().cancel()
      piano.dispose()
    }
  }, [attempt])

  function stop() {
    session.current++
    Tone.getTransport().stop().cancel()
    sampler.current?.releaseAll()
    setPlaying(false)
    setRepeating(false)
    setBeat(-1)
  }

  async function play(
    sequence: string[][],
    { speed, lower, pauseToRepeat }: { speed: number; lower: boolean; pauseToRepeat: boolean },
    select: (i: number) => void
  ) {
    if (status !== 'ready') return
    stop()
    const id = session.current
    setPlaying(true)
    try {
      await Tone.start()
      if (id !== session.current) return
      const transport = Tone.getTransport()
      const draw = Tone.getDraw()
      const interval = beatDuration(speed)
      let cursor = 0
      const scheduleRepeatGap = () => {
        transport.scheduleOnce((time) => {
          draw.schedule(() => {
            if (session.current !== id) return
            setRepeating(false)
            setBeat(-1)
          }, time)
        }, cursor)
        cursor += 1 // Fixed seconds, independent of playback speed.
      }
      for (const [index, pitches] of sequence.entries()) {
        if (!pitches.length) break
        const hasNext = !!sequence[index + 1]?.length
        const duration = pitches.length * interval
        // Schedule both turns on the audio clock so the silent turn matches the phrase exactly.
        const scheduleTurn = (silent: boolean) => {
          pitches.forEach((note, i) => {
            transport.scheduleOnce((time) => {
              if (session.current !== id) return
              if (!silent) {
                const octave = Number(note.slice(-1)) - Number(lower)
                const key = note[0].toUpperCase() + note.slice(1, -1) + octave
                sampler.current?.triggerAttackRelease(key, 0.5 / speed, time)
              }
              draw.schedule(() => {
                if (session.current !== id) return
                if (!silent && !i) select(index)
                setRepeating(silent)
                setBeat(i)
              }, time)
            }, cursor + i * interval)
          })
          cursor += duration
        }
        scheduleTurn(false)
        if (!hasNext) break
        if (pauseToRepeat) {
          scheduleRepeatGap()
          scheduleTurn(true)
          scheduleRepeatGap()
        } else cursor += 0.5
      }
      transport.scheduleOnce(
        (time) =>
          draw.schedule(() => {
            if (session.current === id) stop()
          }, time),
        cursor
      )
      transport.start(undefined, 0)
    } catch {
      if (session.current === id) {
        stop()
        setStatus('error')
      }
    }
  }

  return { beat, playing, repeating, status, stop, play, retry: () => retry((n) => n + 1) }
}
