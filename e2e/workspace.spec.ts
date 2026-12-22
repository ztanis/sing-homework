import { expect, test } from '@playwright/test'

import { mockPiano } from './piano'

test.beforeEach(async ({ page }) => {
  await mockPiano(page)
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('Denied', 'NotAllowedError')
    }
  })
})

test('practice and edit keep the same piece', async ({ page }) => {
  await page.goto('/?practice')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.vf-stavenote')).toHaveCount(9)
  await button('Playback settings').click()
  await page.getByLabel('Sing with').selectOption('1')
  await page.getByLabel('Speed').selectOption('0.75')
  await button('Next piece').click()
  await page.screenshot({ path: test.info().outputPath('practice.png') })
  await button('Edit').click()
  await expect(page.locator('#notes')).toHaveValue(/^c#4/)
  await button('Copy piece').click()
  await page.keyboard.press('Escape')
  await expect(button('Copy piece')).toBeFocused()
  await page.locator('#lyrics').fill('Do Re Mi')
  await button('Practice').click()
  await expect(button('Share')).toBeDisabled()
  await expect(button('Copy practice link')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await button('Edit').click()
  await expect(page.locator('#lyrics')).toHaveValue('Do Re Mi')
})

test('new exercise, undo, copy and save', async ({ page }) => {
  await page.goto('/#exercise=1-2-3-4-5-4-3-2-1&variant=1')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Exercises').click()
  await button('New Exercise').click()
  await expect(page.locator('#notes')).toBeFocused()
  await page.locator('#notes').fill('c d e')
  await button('Delete').click()
  await button('Undo deletion').click()
  await expect(page.locator('#notes')).toHaveValue('c d e')
  await button('Copy piece').click()
  await page.getByRole('spinbutton').first().fill('1')
  await button('Copy').click()
  await expect(page.locator('#notes')).toHaveValue('c#4 d#4 f4')
  await button('Save').click()
  await page.getByRole('dialog').getByRole('textbox').first().fill('Morning')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Morning' })).toBeVisible()
  await expect(button('Share')).toBeDisabled()
  await expect(button('Next piece')).toBeDisabled()
  await button('Playback settings').click()
  await expect(page.getByLabel('Sing with')).toHaveCount(0)
  await expect(page.getByLabel('Piano')).toBeVisible()
  await expect(page.getByLabel('Speed')).toBeVisible()
  await expect(button('Up a semitone')).toBeVisible()
  await page.reload()
  await expect(button('Share')).toBeDisabled()
})

test('auto play follows the score and stops on edit', async ({ page }) => {
  await page.goto('/#exercise=1-2-3-4-5-4-3-2-1&speed=2&autoPlay=1')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('.sounding')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Piece 2' })).toBeVisible()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await expect(page.locator('.sounding')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Preview', exact: true })).toBeEnabled()
})

for (const locale of ['en', 'uk'])
  test('responsive workspace ' + locale, async ({ page }) => {
    await page.addInitScript((lang) => localStorage.setItem('locale', lang), locale)
    await page.goto('/?practice')
    await expect(page.locator('.vf-stavenote')).toHaveCount(9)
    for (const width of [1360, 390, 320, 768]) {
      await page.setViewportSize({ width, height: width > 900 ? 900 : 844 })
      for (const mode of [0, 1]) {
        await page.locator('.modes button').nth(mode).click()
        await expect(page.locator('.vf-stavenote')).toHaveCount(9)
        await page.screenshot({
          path: test.info().outputPath(locale + width + '-' + mode + '.png'),
          fullPage: true,
        })
        expect.soft(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
        if (!mode) {
          await expect(page.locator('.play')).toBeInViewport()
          const gear = page.locator('[aria-controls="playback-settings"]')
          await expect(gear).toHaveAttribute('aria-expanded', 'false')
          await gear.click()
          await page.screenshot({
            path: test.info().outputPath(locale + width + '-settings.png'),
            fullPage: true,
          })
          await gear.click()
        }
      }
    }
  })

test('practice link restores settings and edited presets cannot be shared', async ({ page }) => {
  await page.goto('/?practice')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Playback settings').click()
  await page.getByLabel('Sing with').selectOption('1')
  await page.getByLabel('Speed').selectOption('0.75')
  await page.getByLabel('Piano').selectOption('1')
  await button('Up a semitone').click()
  await page.getByRole('switch', { name: 'Auto play' }).click()
  await page.getByRole('switch', { name: 'Pause to repeat' }).click()
  await page.getByRole('switch', { name: 'Pitch detection' }).click()
  await button('Share').click()
  const url = await page.getByRole('textbox').inputValue()
  const student = await page.context().browser()!.newPage()
  await student.goto(url)
  const gear = student.getByRole('button', { name: 'Playback settings' })
  await expect(gear).toHaveAttribute('aria-expanded', 'false')
  await gear.click()
  await expect(student.getByLabel('Piano')).toHaveValue('1')
  await expect(student.getByLabel('Sing with')).toHaveValue('1')
  await expect(student.getByLabel('Speed')).toHaveValue('0.75')
  await expect(student.getByRole('switch', { name: 'Auto play' })).toBeChecked()
  await expect(student.getByRole('switch', { name: 'Pause to repeat' })).toBeChecked()
  await expect(student.getByRole('switch', { name: 'Pitch detection' })).not.toBeChecked()
  await expect(student.locator('.tag')).toHaveText('C♯4 – G♯4')
  await student.close()
  await page.keyboard.press('Escape')
  await button('Edit').click()
  await page.locator('#notes').fill('d e f')
  await button('Practice').click()
  await expect(button('Share')).toBeDisabled()
  await expect(page).not.toHaveURL(/#exercise=/)
})

test('notation handles long phrases, flats, and the full preset range', async ({ page }) => {
  await page.goto('/#exercise=orpeggio')
  await page.getByRole('button', { name: /Piece 11 / }).click()
  await expect(page.locator('.vf-stavenote')).toHaveCount(7)
  await expect(page.locator('.tag')).toHaveText('C5 – C6')
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.locator('#notes').fill('bb3 c d eb f g a bb')
  await expect(page.locator('.vf-stavenote')).toHaveCount(8)
  await page.getByRole('button', { name: 'Practice' }).click()
  await page.getByRole('button', { name: 'Playback settings' }).click()
  await page.getByRole('button', { name: 'Up a semitone' }).click()
  await expect(page.locator('.tag')).toHaveText('B3 – B4')
})

test('piano failure keeps the staff visible and offers a working retry', async ({ page }) => {
  const fail = (route: import('@playwright/test').Route) => route.abort()
  await page.route('https://tonejs.github.io/**', fail)
  await page.goto('/?practice')
  const retry = page.getByRole('button', { name: 'Retry' })
  await expect(retry).toBeVisible()
  await expect(page.locator('.vf-stavenote')).toHaveCount(9)
  await page.unroute('https://tonejs.github.io/**', fail)
  await retry.click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 15000 })
})

test('keyboard access and piano selection survive rotation and navigation', async ({ page }) => {
  const portrait = { width: 390, height: 844 }
  await page.setViewportSize(portrait)
  await page.goto('/?practice')
  const gear = page.getByRole('button', { name: 'Playback settings' })
  const piano = page.getByLabel('Piano')
  await gear.focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('switch')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Speed')).toBeFocused()
  await piano.selectOption('1')
  const link = page.url()
  await gear.press('Space')
  await expect(piano).toBeHidden()
  expect(page.url()).toBe(link)
  await gear.click()
  for (const viewport of [{ width: 844, height: 390 }, portrait]) {
    await page.setViewportSize(viewport)
    await expect(piano).toBeVisible()
    await expect(piano).toHaveValue('1')
    await expect(page.locator('.tag')).toHaveText('C4 – G4')
  }
  await page.getByRole('button', { name: 'Next piece' }).click()
  await expect(piano).toBeVisible()
  await expect(piano).toHaveValue('1')
})

test('toggling the panel keeps playback running until a setting changes', async ({ page }) => {
  await page.goto('/?practice')
  const gear = page.getByRole('button', { name: 'Playback settings' })
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  const notes = page.locator('.vf-stavenote')
  await expect(notes.nth(1)).toHaveClass(/sounding/)
  await gear.click()
  await gear.click()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
  await expect(notes.nth(3)).toHaveClass(/sounding/)
  await gear.click()
  await page.getByLabel('Speed').selectOption('0.75')
  await expect(page.locator('.sounding')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
})

test('repeat turns match the preceding piece with a second on either side', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'currentExercise',
      JSON.stringify({
        name: 'Timing',
        pieces: ['c d | e', 'c d e f g', 'c'].map((noteInput) => ({ noteInput })),
      })
    )
    // Check scheduled audio times instead of measuring wall time between DOM updates.
    const start = AudioBufferSourceNode.prototype.start
    const attacks: number[] = []
    Object.assign(window, { attacks })
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer && Math.abs(this.buffer.duration - 0.1) < 0.001) attacks.push(args[0] ?? 0)
      start.apply(this, args)
    }
  })
  await page.goto('/?practice')
  await page.getByRole('button', { name: 'Playback settings' }).click()
  const pause = page.getByRole('switch', { name: 'Pause to repeat' })
  const auto = page.getByRole('switch', { name: 'Auto play' })
  await expect(pause).toHaveCount(0)
  await auto.click()
  await expect(pause).not.toBeChecked()
  await expect(pause).toHaveAccessibleDescription(/Pitch detection is experimental and may be inaccurate/)
  await pause.click()
  await auto.click()
  await expect(pause).toHaveCount(0)
  await expect(page.locator('#repeat-hint')).toHaveCount(0)
  await auto.click()
  await expect(pause).toBeChecked()
  await page.getByLabel('Speed').selectOption('2')
  const play = page.getByRole('button', { name: 'Play', exact: true })
  // Capture short transitions in the browser so polling cannot skip a gap.
  await page.evaluate(() => {
    const phases: string[] = []
    Object.assign(window, { phases })
    new MutationObserver(() => {
      const piece = document.querySelector('article h2')?.textContent
      const cue = document.querySelector('.repeat-cue')?.textContent
      const phase = piece + ' ' + (document.querySelector('.sounding') ? 'playing' : cue || 'quiet')
      if (phases[phases.length - 1] !== phase) phases.push(phase)
    }).observe(document.querySelector('article')!, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    })
  })
  await play.click()
  await expect(page.getByRole('heading', { name: 'Piece 3' })).toBeVisible({ timeout: 12000 })
  await expect(play).toBeVisible()
  const phases = await page.evaluate(() => (window as Window & { phases: string[] }).phases)
  expect(phases.slice(phases.indexOf('Piece 1 playing'))).toEqual([
    'Piece 1 playing',
    'Piece 1 quiet',
    'Piece 1 Your turn',
    'Piece 1 quiet',
    'Piece 2 playing',
    'Piece 2 quiet',
    'Piece 2 Your turn',
    'Piece 2 quiet',
    'Piece 3 playing',
    'Piece 3 quiet',
    'Piece 3 Your turn',
    'Piece 3 quiet',
  ])
  const times = await page.evaluate(() => (window as Window & { attacks: number[] }).attacks)
  expect(times).toHaveLength(9)
  // 3 and 5 pitches at 0.3 seconds per pitch, each followed by 1s + an equal silent turn + 1s.
  expect(times[3] - times[0]).toBeCloseTo(3.8, 2)
  expect(times[8] - times[3]).toBeCloseTo(5, 2)
})

test('Stop during a repeat cancels the upcoming piece', async ({ page }) => {
  await page.goto('/#exercise=1-2-3-4-5-4-3-2-1&speed=2&autoPlay=1&pauseToRepeat=1')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByText('Your turn', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByText('Your turn', { exact: true })).toHaveCount(0)
  await page.waitForTimeout(4000)
  await expect(page.getByRole('heading', { name: 'Piece 1' })).toBeVisible()
  await expect(page.locator('.sounding')).toHaveCount(0)
})

test('teacher shares a cloud exercise with signed-out students', async ({ page, browser }) => {
  const shareId = 'c8015019-19ff-4e51-94a1-7426826d618a'
  const exercise = {
    name: 'Evening practice',
    pieces: [{ id: 1, noteInput: 'c d e', lyricsInput: '' }],
  }
  await page.route('**/auth/v1/token*', route => route.fulfill({ json: {
    access_token: 'test-token', refresh_token: 'test-refresh', expires_in: 3600,
    token_type: 'bearer', user: { id: 'teacher', email: 'teacher@example.org' },
  } }))
  let uploads = 0
  await page.route('**/rest/v1/exercises*', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    expect(route.request().method()).toBe('POST')
    expect(route.request().postDataJSON()).toMatchObject({ ...exercise, user_id: 'teacher' })
    uploads++
    if (uploads === 1) return route.fulfill({ status: 400, json: { message: 'Save failed' } })
    return route.fulfill({ status: 201, json: {
      ...exercise, id: '35afe24a-15ea-4537-85d8-6ba59447d31f', share_id: shareId,
      created_at: new Date().toISOString(),
    } })
  })
  await page.addInitScript((draft) => {
    const local = { ...draft, id: 'local', source: 'memory', name: 'Private practice', createdAt: 1 }
    localStorage.setItem('currentExercise', JSON.stringify(local))
    localStorage.setItem('exercises', JSON.stringify([local]))
  }, exercise)
  await page.goto('/?practice')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Sign in').click()
  await page.locator('#auth-email').fill('teacher@example.org')
  await page.locator('#auth-password').fill('test-password')
  await page.locator('button[type=submit]').click()
  await expect(page.getByText('teacher@example.org')).toBeVisible()
  await expect(button('Share')).toHaveCount(0)
  await page.setViewportSize({ width: 320, height: 720 })
  await button('Save to cloud').click()
  await page.keyboard.press('Escape')
  expect(uploads).toBe(0)
  await page.setViewportSize({ width: 1280, height: 800 })
  await button('Save to cloud').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox').first().fill(exercise.name)
  const confirm = dialog.getByRole('button', { name: 'Save to cloud' })
  await confirm.click()
  await expect(dialog.getByRole('alert')).toContainText('Save failed')
  await confirm.click()
  await expect(page.getByRole('heading', { name: exercise.name })).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('exercises')!))).toMatchObject([
    { name: 'Private practice', source: 'memory' },
  ])
  await button('Playback settings').click()
  await page.getByLabel('Speed').selectOption('0.75')
  await button('Share').click()
  const url = await page.getByRole('textbox').inputValue()
  expect(url).toContain('#shared=' + shareId + '&speed=0.75')
  await page.keyboard.press('Escape')
  await button('Exercises').click()
  await page.getByRole('button', { name: /^Private practice/ }).click()
  await expect(button('Save to cloud')).toBeVisible()
  const student = await browser.newPage()
  await student.route('**/rest/v1/rpc/shared_exercise', route => {
    expect(route.request().postDataJSON()).toEqual({ link_id: shareId })
    return route.fulfill({ json: exercise })
  })
  await student.goto(url)
  await expect(student.getByRole('heading', { name: exercise.name })).toBeVisible()
  await student.getByRole('button', { name: 'Playback settings' }).click()
  await expect(student.getByLabel('Speed')).toHaveValue('0.75')
  await student.getByRole('button', { name: 'Exercises' }).click()
  await expect(student.getByRole('dialog')).not.toContainText(exercise.name)
  await student.keyboard.press('Escape')
  await student.getByRole('button', { name: 'Edit', exact: true }).click()
  await expect(student.getByRole('button', { name: 'Save a copy' })).toBeVisible()
  await student.route('**/rest/v1/rpc/shared_exercise', route => route.fulfill({ status: 406, json: {} }))
  await student.reload()
  await expect(student.getByRole('alert')).toHaveText('This exercise is unavailable.')
  await student.close()
})

for (const locale of ['uk', 'en']) {
  test('repeat controls stay aligned in ' + locale, async ({ page }) => {
    await page.addInitScript((lang) => localStorage.setItem('locale', lang), locale)
    await page.goto('/?practice#autoPlay=1&pauseToRepeat=1')
    await page.locator('[aria-controls="playback-settings"]').click()
    const settings = page.locator('#playback-settings')
    for (const width of [1360, 960, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      await expect(settings.getByRole('switch')).toHaveCount(2)
      const [repeat, pitch, mic] = await settings.locator('.practice-options button').evaluateAll(
        buttons => buttons.map(button => button.getBoundingClientRect().top)
      )
      expect(repeat).toBe(pitch)
      if (width === 1360) expect(mic).toBe(pitch)
      expect(await settings.evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(await settings.evaluate(el => el.clientWidth))
      await settings.screenshot({ path: test.info().outputPath(locale + width + '-controls.png') })
    }
  })
}
