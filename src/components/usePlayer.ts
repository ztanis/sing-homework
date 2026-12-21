import { useEffect, useRef, useState } from 'react'
import * as Tone from 'tone'

export function usePlayer() {
  const sampler = useRef<Tone.Sampler>()
  const session = useRef(0)
  const [attempt, retry] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [playing, setPlaying] = useState(false)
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
    setBeat(-1)
  }

  async function play(sequence: string[][], speed: number, lower: boolean, select: (i: number) => void) {
    if (status !== 'ready') return
    stop()
    const id = session.current
    setPlaying(true)
    try {
      await Tone.start()
      if (id !== session.current) return
      const transport = Tone.getTransport()
      const draw = Tone.getDraw()
      let cursor = 0
      for (const [index, pitches] of sequence.entries()) {
        if (!pitches.length) break
        if (index) cursor += 0.5
        pitches.forEach((note, i) => {
          const key = note[0].toUpperCase() + note.slice(1, -1) + (Number(note.slice(-1)) - Number(lower))
          transport.scheduleOnce((time) => {
            if (session.current !== id) return
            sampler.current?.triggerAttackRelease(key, 0.5 / speed, time)
            draw.schedule(() => {
              if (session.current !== id) return
              if (!i) select(index)
              setBeat(i)
            }, time)
          }, cursor)
          cursor += 0.6 / speed
        })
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

  return { beat, playing, status, stop, play, retry: () => retry((n) => n + 1) }
}
