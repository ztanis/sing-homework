import { PitchDetector } from 'pitchy'
import { getContext } from 'tone'
import { pitch, pitchName, transpose } from './music'

export type Microphone = {
  listen: (
    start: number,
    interval: number,
    count: number,
    writtenOffset: number,
    onPitch: (beat: number, note: string) => void
  ) => void
  pause: () => void
  close: () => void
}

// Work in fractional semitones until a note has settled. The detector never sees
// the target pitch, so a wrong note (including an octave) can still be heard.
function createReader(analyser: AnalyserNode) {
  const rate = analyser.context.sampleRate
  analyser.fftSize = rate > 64000 ? 4096 : 2048
  const samples = new Float32Array(analyser.fftSize)
  const detector = PitchDetector.forFloat32Array(samples.length)
  detector.minVolumeAbsolute = 0.002
  // Prefer the full period when a loud overtone almost matches the fundamental.
  detector.clarityThreshold = 0.94
  let lastBeat = -1
  let stable: number | null = null
  let quiet = 0
  const recent: number[] = []

  return (beat: number) => {
    if (beat !== lastBeat) {
      recent.length = 0
      quiet = 0
      lastBeat = beat
    }
    analyser.getFloatTimeDomainData(samples)
    const [hz, clarity] = detector.findPitch(samples, rate)
    if (!(clarity >= 0.78 && hz >= 60 && hz <= 2100)) {
      if (++quiet < 2) return undefined
      recent.length = 0
      stable = null
      return null
    }
    quiet = 0
    const estimate = pitch('a4') + 12 * Math.log2(hz / 440)
    // Drop a stale live reading while a new pitch settles.
    if (stable !== null && Math.abs(estimate - stable) > 0.9) stable = null
    recent.push(estimate)
    if (recent.length > 5) recent.shift()
    if (recent.length < 4) return stable === null ? null : undefined

    // Reject isolated octave jumps and average vibrato over about 130 ms.
    const sorted = [...recent].sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)]
    const cluster = recent.filter((n) => Math.abs(n - median) <= 0.75)
    if (cluster.length < 4 || Math.abs(estimate - median) > 0.75) return stable === null ? null : undefined
    const center = cluster.reduce((sum, n) => sum + n, 0) / cluster.length
    if (stable === null || Math.abs(center - stable) > 0.62) stable = Math.round(center)
    return pitchName(stable)
  }
}

export function createMicrophone(
  stream: MediaStream,
  report: (note: string | null) => void,
  lost: () => void
): Microphone {
  const track = stream.getAudioTracks()[0]
  if (!track || track.readyState !== 'live') throw new Error('No live audio input')
  track.enabled = false
  const context = getContext()
  const source = context.createMediaStreamSource(stream)
  const highpass = context.createBiquadFilter()
  highpass.type = 'highpass'
  highpass.frequency.value = 65
  const lowpass = context.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 2200
  highpass.connect(lowpass)
  let frame = 0

  function pause() {
    cancelAnimationFrame(frame)
    source.disconnect()
    lowpass.disconnect()
    track.enabled = false
    report(null)
  }

  function listen(
    start: number,
    interval: number,
    count: number,
    writtenOffset: number,
    onPitch: (beat: number, note: string) => void
  ) {
    // A new analyser keeps samples from the preceding turn out of this window.
    const analyser = context.createAnalyser()
    const read = createReader(analyser)
    source.connect(highpass)
    lowpass.connect(analyser) // No connection to the audio output.
    track.enabled = true
    let last = 0
    // The singer and the input device can both lag the beat. Skip the tail of
    // the previous vowel, leaving at least 75% of each beat for new readings.
    const transition = Math.min(interval * 0.25, 0.15)
    function sample(now: number) {
      const elapsed = context.immediate() - start
      if (elapsed >= interval * count) return pause()
      const beat = Math.floor(elapsed / interval)
      if (elapsed >= 0 && (beat === 0 || elapsed - beat * interval >= transition) && now - last >= 29) {
        // Map the sung pitch back to the score once for both live feedback and history.
        const detected = read(beat)
        const note = detected ? transpose(detected, writtenOffset) : detected
        if (note !== undefined) report(note)
        if (note) onPitch(beat, note)
        last = now
      }
      frame = requestAnimationFrame(sample)
    }
    frame = requestAnimationFrame(sample)
  }

  function close() {
    track.removeEventListener('ended', lost)
    pause()
    stream.getTracks().forEach((t) => t.stop())
  }
  track.addEventListener('ended', lost)
  return { listen, pause, close }
}
