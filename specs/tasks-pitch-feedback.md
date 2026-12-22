# Pitch feedback tasks

[Change request](change-request-pitch-feedback.md) · [Practice](practice.md)

- [x] **PF-1 · Microphone lifecycle** — Request access on Play only for a sequence with a singing turn. Handle denial, cancellation, input loss and cleanup. Keep piano playback independent of microphone availability.
- [x] **PF-2 · Pitch detection** — Run Pitchy locally during each singing turn. Filter unreliable input and convert stable frequencies to chromatic pitches with octave information.
- [x] **PF-3 · Score feedback** — Track the active written beat across wraps and resizing. Distinguish matching and different pitches, with an alternate staff when space is limited.
- [x] **PF-4 · Practice integration** — Add English and Ukrainian listening, note and permission messages. Preserve repeat timing and keep feedback out of shared or saved exercises.
- [x] **PF-5 · Verification** — Exercise the above with generated browser audio, denied access, different playback speeds, transposition and mobile layouts. Run the existing suite and production build.

- [x] **PF-6 · Singing history** — Draw a [review staff](../src/components/PitchHistory.tsx) below playback and settings for each attempt. Keep sung notes, corrections and original targets until the singer clears history or reloads. Verify Auto play, replay, transposition, phone layout and Stop.
- [x] **PF-7 · Vocal pitch accuracy** — Smooth vibrato before choosing a note, filter background noise and prevent the previous vowel from being logged again during a beat change. Explain empty attempts. Test a five-note pattern at two octaves with delayed, noisy input.

## Verification

The production build and all 30 Chromium tests passed. [View singing history for the two simulated five-note patterns](design/implemented/triad-test.png).

The [pitch tests](../e2e/pitch.spec.ts) feed generated audio through a browser MediaStream into the actual Pitchy detector. They cover permission denial, a delayed grant after Stop, input loss, 440 Hz, octave differences, transposition, silence, accidentals, repeated notes, score wrapping and rotation.

The [detector](../src/lib/singing.ts) averages at least four consistent readings from the last five before rounding to a note. It uses a minimum amplitude of 0.002 and accepts clarity scores of at least 0.78. Pitchy's separate peak selection threshold is 0.94. After the first beat, analysis skips the first quarter of each beat up to 150 ms to avoid counting the previous vowel twice.

The simulated 1–3–5–3–1 patterns include a strong second harmonic, a 20-cent sharp offset, 40 cents of vibrato at 5.5 Hz and background noise. Both C4 and D4 patterns produced one match per beat. With a 160 ms delay, the C3 pattern produced five notes one octave below the C4 targets. These checks use generated sound. Physical microphone behavior and the singer’s original audio remain unverified.
