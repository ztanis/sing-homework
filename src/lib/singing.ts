import { PitchDetector } from 'pitchy'
import { getContext } from 'tone'
import { pitch, pitchName, transpose } from './music'

export type Microphone = {
  listen: (
    start: number,
    interval: number,
    count: number,
    writtenOffset: number,
    onPitch: (beat: number, note: string) => void,
    onBeat: (beat: number) => void
  ) => void
  monitor: () => void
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
  let stable: number | null = null
  let lastConfirmed = -Infinity
  const recent: { time: number; value: number }[] = []

  return (time: number) => {
    // Bridge brief interruptions in voicing, without grading held readings.
    if (time - lastConfirmed > 0.12) stable = null
    while (recent.length && time - recent[0].time > 0.14) recent.shift()
    analyser.getFloatTimeDomainData(samples)
    let [hz, clarity] = detector.findPitch(samples, rate)
    // A lip or tongue trill can make the slow pulse the strongest period.
    // Only then try an earlier, weaker peak for the underlying voiced sound.
    if (hz > 0 && hz < 60) {
      detector.clarityThreshold = 0.7
      const voiced = detector.findPitch(samples, rate)
      detector.clarityThreshold = 0.94
      hz = voiced[0]
      clarity = voiced[1]
    }
    if (clarity >= 0.6 && hz >= 60 && hz <= 2100) {
      const value = pitch('a4') + 12 * Math.log2(hz / 440)
      recent.push({ time, value })
      if (recent.length > 7) recent.shift()
      // Require agreement with the latest estimate, even when clarity dips
      // during a trill. A new pitch can settle before the old one ages out.
      const cluster = recent.filter((sample) => Math.abs(sample.value - value) <= 0.8)
      if (cluster.length >= 3) {
        const center = cluster.reduce((sum, sample) => sum + sample.value, 0) / cluster.length
        if (stable === null || Math.abs(center - stable) > 0.55) stable = Math.round(center)
        lastConfirmed = time
        // A few overlapping frames can come from a single short transient.
        // Show it live, but only use sustained observations for alignment.
        const live = pitchName(stable)
        const since = cluster[0].time
        return { live, note: time - since >= 0.065 ? live : null, since }
      }
    }
    return { live: stable === null ? null : pitchName(stable), note: null, since: time }
  }
}

export function requestInput() {
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
  })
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

  function run(turn?: {
    start: number
    interval: number
    count: number
    writtenOffset: number
    onPitch: (beat: number, note: string) => void
    onBeat: (beat: number) => void
  }) {
    // A new analyser keeps samples from the preceding turn out of this window.
    const analyser = context.createAnalyser()
    const read = createReader(analyser)
    source.connect(highpass)
    lowpass.connect(analyser) // No connection to the audio output.
    track.enabled = true
    let last = 0
    let delay: number | undefined
    let previousBeat = -1
    function sample(now: number) {
      const time = context.immediate()
      const elapsed = turn ? time - turn.start : 0
      if (turn && elapsed >= turn.interval * turn.count + (delay ?? 0)) {
        pause()
        turn.onBeat(-1)
        return
      }
      if (elapsed >= 0 && now - last >= 15) {
        const { live, note, since } = read(time)
        if (!turn) report(live)
        else {
          // Estimate onset once per phrase, without looking at the target.
          // Leave room for the last note inside the one-second piano gap.
          if (delay === undefined && note) {
            const onset = since - turn.start
            delay = onset <= Math.min(0.8, turn.interval * 1.25) ? Math.max(0, onset - 0.04) : 0
          }
          const position = elapsed - (delay ?? 0)
          const beat = Math.floor(position / turn.interval)
          if (beat !== previousBeat) {
            turn.onBeat(beat)
            previousBeat = beat
          }
          const beatStart = turn.start + (delay ?? 0) + beat * turn.interval
          // Exclude overlapping audio from the prior vowel, while allowing
          // a short, steady note to register early in the beat.
          const fresh = beat === 0 || (time >= beatStart + 0.11 && since >= beatStart)
          if (fresh && note) {
            const sung = transpose(note, turn.writtenOffset)
            report(sung)
            turn.onPitch(beat, sung)
          } else if (!live) report(null)
        }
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
  return {
    listen: (start, interval, count, writtenOffset, onPitch, onBeat) =>
      run({ start, interval, count, writtenOffset, onPitch, onBeat }),
    monitor: () => run(),
    pause,
    close,
  }
}
