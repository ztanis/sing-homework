import { useEffect, useRef, useState } from 'react'
import * as Tone from 'tone'
import { createMicrophone, type Microphone } from '../lib/singing'

export const beatDuration = (speed: number) => 0.6 / speed

export function usePlayer() {
  const sampler = useRef<Tone.Sampler>()
  const microphone = useRef<Microphone>()
  const [micStatus, setMicStatus] = useState<'off' | 'requesting' | 'ready' | 'unavailable'>('off')
  const [sung, setSung] = useState<string | null>(null)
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
      microphone.current?.close()
      microphone.current = undefined
      piano.dispose()
    }
  }, [attempt])

  function stop() {
    session.current++
    Tone.getTransport().stop().cancel()
    microphone.current?.close()
    microphone.current = undefined
    setMicStatus('off')
    sampler.current?.releaseAll()
    setPlaying(false)
    setRepeating(false)
    setBeat(-1)
  }

  // Background tabs can suspend the animation frames that end a turn.
  useEffect(() => {
    if (micStatus !== 'ready' && micStatus !== 'requesting') return
    const hide = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', stop)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', stop)
    }
  }, [micStatus])

  async function prepareMicrophone(id: number) {
    setMicStatus('requesting')
    let stream: MediaStream | undefined
    const unavailable = () => {
      if (session.current !== id) return
      microphone.current?.close()
      microphone.current = undefined
      setMicStatus('unavailable')
    }
    try {
      // Prefer unprocessed singing over speech-oriented noise gates and gain changes.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      })
      if (session.current !== id) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      microphone.current = createMicrophone(stream, setSung, unavailable)
      setMicStatus('ready')
    } catch {
      stream?.getTracks().forEach((track) => track.stop())
      unavailable()
    }
  }

  async function play(
    sequence: string[][],
    { speed, lower, pauseToRepeat }: { speed: number; lower: boolean; pauseToRepeat: boolean },
    select: (i: number) => void,
    startAttempt: (index: number) => (beat: number, note: string) => void
  ) {
    if (status !== 'ready') return
    stop()
    const id = session.current
    setPlaying(true)
    try {
      await Tone.start()
      if (id !== session.current) return
      // The queue contains only the current piece in Edit and when Auto play is off.
      if (pauseToRepeat && sequence[0]?.length && sequence[1]?.length) {
        await prepareMicrophone(id)
        if (id !== session.current) return
      }
      const transport = Tone.getTransport()
      const draw = Tone.getDraw()
      const interval = beatDuration(speed)
      let cursor = 0
      const scheduleRepeatGap = () => {
        transport.scheduleOnce((time) => {
          draw.schedule(() => {
            if (session.current !== id) return
            microphone.current?.pause()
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
                if (silent && !i && microphone.current) {
                  microphone.current.listen(time, interval, pitches.length, lower ? 12 : 0, startAttempt(index))
                }
                // Don't show the last vowel against a new target while its pitch settles.
                if (silent && note !== pitches[i - 1]) setSung(null)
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

  return { beat, playing, repeating, micStatus, sung, status, stop, play, retry: () => retry((n) => n + 1) }
}
