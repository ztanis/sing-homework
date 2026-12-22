import { test, expect, type Page } from '@playwright/test'
import { mockPiano } from './piano'

declare global {
  interface Window {
    mic: {
      calls: number
      stream?: MediaStream
      tone?: OscillatorNode
      pulse?: OscillatorNode
      volume?: GainNode
      resolve?: () => void
    }
  }
}

async function setup(page: Page, notes: string[], options = 'speed=2', permission = 'allow') {
  await mockPiano(page)
  // Feed Web Audio into a MediaStream. The detector and analyser run unmodified.
  await page.addInitScript(
    ({ notes, permission }) => {
      localStorage.setItem(
        'currentExercise',
        JSON.stringify({
          name: 'Pitch practice',
          pieces: notes.map((noteInput) => ({ noteInput })),
        })
      )
      window.mic = { calls: 0 }
      navigator.mediaDevices.getUserMedia = async () => {
        window.mic.calls++
        if (permission === 'deny') throw new DOMException('Denied', 'NotAllowedError')
        const audio = new AudioContext()
        await audio.resume()
        const tone = audio.createOscillator()
        const volume = audio.createGain()
        volume.gain.value = 0.25
        const { stream } = tone.connect(volume).connect(audio.createMediaStreamDestination())
        tone.start()
        Object.assign(window.mic, { stream, tone, volume })
        if (permission === 'pending')
          await new Promise<void>((resolve) => {
            window.mic.resolve = resolve
          })
        return stream
      }
    },
    { notes, permission }
  )
  await page.goto('/#autoPlay=1&pauseToRepeat=1&' + options)
}

const play = (page: Page) => page.locator('button.play').click()
const track = (page: Page) =>
  page.evaluate(() => {
    const t = window.mic.stream?.getAudioTracks()[0]
    return t?.readyState === 'live' ? (t.enabled ? 'live' : 'muted') : t?.readyState
  })

test('only singing turns request input, and only the active beat is marked', async ({ page }) => {
  await setup(page, ['a a a a', 'c'])
  expect(await page.evaluate(() => window.mic.calls)).toBe(0)
  await play(page)
  await expect(page.locator('.sounding')).toHaveCount(1)
  await expect.poll(() => track(page)).toBe('muted')
  await expect(page.locator('.pitch-overlay')).toHaveCount(0)
  await expect(page.locator('.pitch-match')).toHaveCount(1)
  await expect(page.getByText('You sang A4 ✓')).toBeVisible()
  expect(await track(page)).toBe('live')
  const first = await page.locator('.pitch-match').getAttribute('transform')
  await expect(page.locator('.pitch-match')).not.toHaveAttribute('transform', first!)
  await expect(page.locator('.pitch-match')).toHaveCount(1)
  await page.screenshot({ path: test.info().outputPath('match.png') })
  await expect(page.locator('.pitch-overlay')).toHaveCount(0)
  expect(await track(page)).toBe('muted')
  await expect(page.getByRole('heading', { name: 'Piece 2' })).toBeVisible()
  await expect.poll(() => track(page)).toBe('ended')
  expect(await page.evaluate(() => window.mic.calls)).toBe(1)
})

test('a different note, silence and octave changes follow a transposed score on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await setup(page, ['g#5 g#5 g#5 g#5 | g#5 g#5', 'd'], 'speed=0.75&transpose=1&octaveLower=1')
  await play(page)
  await expect(page.locator('.pitch-match')).toBeVisible({ timeout: 9000 })
  await expect(page.locator('.pitch-label')).toContainText('A5')
  await page.evaluate(() => {
    window.mic.tone!.frequency.value = 329.628
  })
  await expect(page.locator('.pitch-overlay .sung-note')).toBeVisible()
  await expect(page.locator('.pitch-label')).toHaveText('You sang E5 · Written A5')
  await page.screenshot({ path: test.info().outputPath('different.png') })
  await page.evaluate(() => {
    window.mic.tone!.frequency.value = 369.994
  })
  await expect(page.locator('.pitch-label')).toHaveText('You sang F♯5 · Written A5')
  await expect(page.locator('.sung-note')).toBeVisible()
  await page.evaluate(() => {
    window.mic.volume!.gain.value = 0
  })
  await expect(page.getByText('Listening…')).toBeVisible()
  await expect(page.locator('.sung-note')).toHaveCount(0)
  await page.evaluate(() => {
    window.mic.tone!.frequency.value = 82.407
    window.mic.volume!.gain.value = 0.25
  })
  await expect(page.locator('.sung-staff .sung-note')).toBeVisible()
  await expect(page.locator('.pitch-label')).toHaveText('You sang E3 · Written A5')
  await page.setViewportSize({ width: 320, height: 680 })
  await expect(page.locator('.sung-staff .sung-note')).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.screenshot({ path: test.info().outputPath('compact.png') })
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(page.locator('.pitch-overlay')).toHaveCount(1)
  await page.getByRole('button', { name: 'Stop' }).click()
  expect(await track(page)).toBe('ended')
  await expect(page.locator('.pitch-feedback')).toHaveCount(0)
})

test('denial preserves both turns without a second request', async ({ page }) => {
  await setup(page, ['c d', 'e f', 'g'], 'speed=2', 'deny')
  await play(page)
  await expect(page.getByText(/Continuing without live notes/)).toBeVisible()
  await expect(page.locator('.pitch-history')).toHaveCount(0)
  for (const n of [1, 2]) {
    await expect(page.getByRole('heading', { name: 'Piece ' + n })).toBeVisible()
    await expect(page.getByText('Your turn', { exact: true })).toBeVisible()
    await expect(page.locator('.pitch-overlay')).toHaveCount(0)
  }
  await expect(page.getByRole('heading', { name: 'Piece 3' })).toBeVisible()
  expect(await page.evaluate(() => window.mic.calls)).toBe(1)
})

test('only repeat practice requests input when starting on the final piece', async ({ page }) => {
  await setup(page, ['a a a', 'b b b'])
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await expect(page.locator('.sounding')).toHaveCount(1)
  await page.getByRole('button', { name: 'Practice' }).click()
  await page.getByRole('button', { name: 'Next piece' }).click()
  await page.getByRole('switch', { name: 'Auto play' }).click()
  await play(page)
  await expect(page.locator('.sounding')).toHaveCount(1)
  expect(await page.evaluate(() => window.mic.calls)).toBe(0)
  await page.getByRole('switch', { name: 'Auto play' }).click()
  await play(page)
  await expect(page.getByText('Your turn', { exact: true })).toBeVisible()
  await expect(page.locator('.history-attempt')).toContainText('Piece 2')
  expect(await page.evaluate(() => window.mic.calls)).toBe(1)
})

test('late permission after Stop releases input without starting playback', async ({ page }) => {
  await setup(page, ['a', 'b'], 'speed=2', 'pending')
  await play(page)
  await expect.poll(() => page.evaluate(() => !!window.mic.resolve)).toBe(true)
  await page.getByRole('button', { name: 'Stop' }).click()
  await page.evaluate(() => window.mic.resolve!())
  await expect.poll(() => track(page)).toBe('ended')
  await expect(page.locator('.sounding')).toHaveCount(0)
})

test('wrapped Ukrainian score follows a flat and clears feedback if input ends', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await page.addInitScript(() => localStorage.setItem('locale', 'uk'))
  await setup(page, ['bb bb bb bb | bb bb bb bb', 'd'])
  await play(page)
  await expect.poll(() => track(page)).toBe('muted')
  await page.evaluate(() => {
    window.mic.tone!.frequency.value = 466.164
  })
  await expect(page.locator('.pitch-label')).toHaveText('Ви заспівали B♭4 ✓')
  const first = await page.locator('.pitch-match').boundingBox()
  await page.waitForFunction(
    () => {
      const y = document.querySelector('.pitch-match')?.getAttribute('transform')?.split(' ')[1]
      return y && parseFloat(y) > 145
    },
    undefined,
    { timeout: 3000 }
  )
  expect(first).toBeTruthy()
  await expect(page.locator('.pitch-match')).toBeInViewport()
  await expect(page.locator('.history-line')).toHaveCount(3)
  await expect(page.locator('.history-note.matched').first()).toContainText('B♭4')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.screenshot({ path: test.info().outputPath('wrapped.png') })
  await page.evaluate(() => window.mic.stream!.getAudioTracks()[0].dispatchEvent(new Event('ended')))
  await expect(page.locator('.pitch-overlay')).toHaveCount(0)
  await expect(page.getByText(/Показ нот співу недоступний/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Фрагмент 2' })).toBeVisible()
  expect(await track(page)).toBe('ended')
})

test('history retains each beat and earlier attempts through auto play and replay', async ({ page }) => {
  await setup(page, ['a g a g', 'g a g a'])
  const history = page.locator('.pitch-history')
  const rows = history.locator('.history-attempt')
  await play(page)
  await expect(history.locator('.matched.history-note').first()).toBeVisible()
  await expect(history.locator('.different.history-note').first()).toBeVisible()
  await expect(rows).toHaveCount(2)
  await expect.poll(() => track(page)).toBe('ended')
  await expect(history.locator('.written.history-note')).toHaveCount(8)
  await expect(history.locator('.matched.history-note')).toHaveCount(4)
  await expect(history.locator('.different.history-note')).toHaveCount(4)
  await expect(rows.first()).toContainText('Piece 2')
  await expect(rows.last()).toContainText('Piece 1')
  await page.screenshot({ path: test.info().outputPath('history.png'), fullPage: true })
  await page.getByRole('button', { name: 'Playback settings' }).click()
  await page.getByRole('button', { name: 'Up a semitone' }).click()
  await expect(rows.last().locator('.written.history-note .history-caption').first()).toHaveText('A4')
  await play(page)
  await expect(rows).toHaveCount(3)
  await expect(rows.first().locator('.written.history-note .history-caption').first()).toHaveText('G♯4')
  await page.getByRole('button', { name: 'Stop' }).click()
  await page.getByRole('button', { name: 'Clear history' }).click()
  await expect(history).toHaveCount(0)
})

test('history keeps only the match on one beat after silence and Stop on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await setup(page, ['c5', 'd'], 'speed=0.25')
  const history = page.locator('.pitch-history')
  await page.getByRole('button', { name: 'Playback settings' }).click()
  await play(page)
  await expect(history.locator('.history-note.different')).toHaveText('↓A4', { timeout: 9000 })
  await page.evaluate(() => {
    window.mic.tone!.frequency.value = 523.25
  })
  await expect(history.locator('.history-note.matched')).toHaveText('✓C5')
  await page.evaluate(() => {
    window.mic.tone!.frequency.value = 440
  })
  await expect(page.locator('.pitch-label')).toContainText('You sang A4')
  await page.evaluate(() => {
    window.mic.volume!.gain.value = 0
  })
  await expect(page.getByText('Listening…')).toBeVisible()
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(history.locator('.history-note')).toHaveText(['C5', '✓C5'])
  await expect(page.locator('#playback-settings + .pitch-history')).toBeVisible()
  await page.screenshot({ path: test.info().outputPath('history-mobile.png'), fullPage: true })
  await page.getByRole('button', { name: 'Playback settings' }).click()
  await expect(history.locator('.history-note')).toHaveText(['C5', '✓C5'])
  await page.setViewportSize({ width: 320, height: 680 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.reload()
  await expect(page.locator('.staff svg')).toBeVisible()
  await expect(history).toHaveCount(0)
})

async function singTriads(page: Page, melodies: number[][], delay: number) {
  // Replace the test oscillator with a synthetic vowel when each turn starts.
  // The actual microphone path, filters, pitch detector and timing remain in use.
  await page.locator('.repeat-cue').waitFor({ state: 'attached' })
  await page.evaluate(
    ({ melodies, delay }) => {
      let turn = 0
      const cue = document.querySelector('.repeat-cue')!
      new MutationObserver(() => {
        if (!cue.textContent) return
        const { tone, volume } = window.mic
        tone!.disconnect()
        const audio = tone!.context
        const melody = melodies[turn++]
        const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * 3), audio.sampleRate)
        const samples = buffer.getChannelData(0)
        let phase = 0,
          seed = 17
        for (let i = 0; i < samples.length; i++) {
          const t = i / audio.sampleRate
          const hz = melody[Math.floor(t / 0.6)]
          const cents = 20 + 40 * Math.sin(2 * Math.PI * 5.5 * t)
          phase += (2 * Math.PI * hz * 2 ** (cents / 1200)) / audio.sampleRate
          seed = (seed * 16807) % 2147483647
          const noise = (seed / 2147483647 - 0.5) * 1.04
          samples[i] =
            0.08 *
            (0.55 * Math.sin(phase) +
              Math.sin(2 * phase) +
              0.12 * Math.sin(3 * phase) +
              0.3 * Math.sin(4 * phase) +
              noise)
        }
        const phrase = audio.createBufferSource()
        phrase.buffer = buffer
        phrase.connect(volume!)
        phrase.start(audio.currentTime + delay)
      }).observe(cue, { childList: true })
    },
    { melodies, delay }
  )
  await play(page)
}

test('triad with vibrato, strong harmonics and noise stays aligned over two turns', async ({ page }) => {
  await setup(page, ['c e g e | c', 'd f# a f# | d', 'c'], 'speed=1')
  await singTriads(
    page,
    [
      [261.63, 329.63, 392, 329.63, 261.63],
      [293.66, 369.99, 440, 369.99, 293.66],
    ],
    0.05
  )
  await expect(page.getByRole('heading', { name: 'Piece 3' })).toBeVisible({ timeout: 22000 })
  const attempts = page.locator('.history-attempt')
  await expect(attempts).toHaveCount(2)
  await expect(attempts.last().locator('.matched .history-caption')).toHaveText([
    '✓C4',
    '✓E4',
    '✓G4',
    '✓E4',
    '✓C4',
  ])
  await expect(attempts.first().locator('.matched .history-caption')).toHaveText([
    '✓D4',
    '✓F♯4',
    '✓A4',
    '✓F♯4',
    '✓D4',
  ])
  await expect(attempts.locator('.different')).toHaveCount(0)
  await page.screenshot({ path: test.info().outputPath('triad.png'), fullPage: true })
})

test('a late lower voice keeps its octave and does not spill onto the next beat', async ({ page }) => {
  await setup(page, ['c e g e | c', 'c'], 'speed=1')
  await singTriads(page, [[130.81, 164.81, 196, 164.81, 130.81]], 0.16)
  await expect(page.getByRole('heading', { name: 'Piece 2' })).toBeVisible({ timeout: 12000 })
  const history = page.locator('.history-attempt')
  await expect(history.locator('.different .history-caption')).toHaveText(['↓C3', '↓E3', '↓G3', '↓E3', '↓C3'])
  await expect(history.locator('.matched')).toHaveCount(0)
})

for (const setting of ['transpose=-12', 'octaveLower=1']) {
  test(`1-3-5-3-1 matches C3 through G3 with ${setting}`, async ({ page }) => {
    await setup(page, [], 'exercise=1-3-5-3-1&' + setting)
    await singTriads(page, [[130.81, 164.81, 196, 164.81, 130.81]], 0.16)
    await expect(page.getByRole('heading', { name: 'Piece 2', exact: true })).toBeVisible({ timeout: 12000 })
    await page.getByRole('button', { name: 'Stop' }).click()
    const history = page.locator('.history-attempt')
    const octave = setting === 'octaveLower=1' ? 4 : 3
    const notes = ['C', 'E', 'G', 'E', 'C'].map((name) => name + octave)
    await expect(history.locator('.written .history-caption')).toHaveText(notes)
    await expect(history.locator('.matched .history-caption')).toHaveText(notes.map((note) => '✓' + note))
    await expect(history.locator('.different')).toHaveCount(0)
  })
}

test('quiet input remains ungraded and shows when no pitch was detected', async ({ page }) => {
  await setup(page, ['c e g', 'a'])
  await play(page)
  await expect.poll(() => track(page)).toBe('muted')
  await page.evaluate(() => {
    window.mic.volume!.gain.value = 0.0001
  })
  await expect(page.getByText(/No steady pitch detected/)).toBeVisible()
  await expect(page.locator('.history-note')).toHaveCount(3)
  await expect(page.locator('.history-note.written')).toHaveCount(3)
})

test('mic test follows pitch without a score and releases input on close', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await setup(page, ['c'])
  await page.getByRole('button', { name: 'Playback settings' }).click()
  await page.getByRole('button', { name: 'Test microphone' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('output')).toHaveText('A4')
  await expect(dialog.getByText('Noise suppression')).toBeVisible()
  await page.evaluate(() => { window.mic.tone!.frequency.value = 220 })
  await expect(dialog.locator('output')).toHaveText('A3')
  expect(await page.evaluate(() => window.mic.calls)).toBe(1)
  await page.keyboard.press('Escape')
  await expect.poll(() => track(page)).toBe('ended')
  await expect(page.locator('.pitch-history')).toHaveCount(0)
})

test('pulsing voice and a short dropout preserve pitch without scoring silence', async ({ page }) => {
  await setup(page, ['a a a a'], 'speed=1')
  await play(page)
  await expect.poll(() => track(page)).toBe('muted')
  await page.evaluate(() => {
    const { tone, volume } = window.mic
    const audio = tone!.context
    const pulse = audio.createOscillator()
    pulse.frequency.value = 26
    const gate = audio.createWaveShaper()
    gate.curve = new Float32Array([0, 0, 1])
    volume!.gain.value = 0
    const depth = audio.createGain()
    depth.gain.value = 0.24
    pulse.connect(gate).connect(depth).connect(volume!.gain)
    pulse.start()
    window.mic.pulse = pulse
  })
  await expect(page.locator('.history-note.matched')).toHaveCount(2, { timeout: 6000 })
  await page.evaluate(() => {
    const { volume } = window.mic
    const now = volume!.context.currentTime
    window.mic.pulse!.stop()
    volume!.gain.setValueAtTime(0, now)
    volume!.gain.setValueAtTime(0.25, now + 0.065)
    volume!.gain.setValueAtTime(0, now + 0.65)
  })
  await expect.poll(() => track(page)).toBe('ended')
  await expect(page.locator('.history-note.matched')).toHaveCount(3)
  await expect(page.locator('.history-note.different')).toHaveCount(0)
})

test('a triad starting one beat late still scores the first and last notes', async ({ page }) => {
  await setup(page, ['c e g e | c', 'd'], 'speed=1')
  await singTriads(page, [[261.63, 329.63, 392, 329.63, 261.63]], 0.6)
  await expect(page.getByRole('heading', { name: 'Piece 2' })).toBeVisible({ timeout: 12000 })
  const history = page.locator('.history-attempt')
  await expect(history.locator('.matched .history-caption')).toHaveText(['✓C4', '✓E4', '✓G4', '✓E4', '✓C4'])
  await expect(history.locator('.different')).toHaveCount(0)
})

test('repeat practice can run without requesting the microphone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await setup(page, ['c d'])
  await page.getByRole('button', { name: 'Playback settings' }).click()
  const repeat = page.getByRole('switch', { name: 'Pause to repeat' })
  const detection = page.getByRole('switch', { name: 'Pitch detection' })
  await expect(detection).toBeChecked()
  expect((await detection.boundingBox())!.y).toBe((await repeat.boundingBox())!.y)
  await detection.click()
  await expect(repeat).toBeChecked()
  await play(page)
  await expect(page.getByText('Your turn', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => window.mic.calls)).toBe(0)
  await expect(page.locator('.pitch-history, .pitch-overlay')).toHaveCount(0)
  await repeat.click()
  await expect(detection).toBeDisabled()
  await repeat.click()
  await expect(detection).toBeChecked()
})
