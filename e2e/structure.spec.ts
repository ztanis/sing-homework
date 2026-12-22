import { expect, test } from '@playwright/test'
import { choices, validate } from '../src/lib/variations'

const token = 'c8015019-19ff-4e51-94a1-7426826d618a'
const pattern = {
  name: '1–2–3–2–1',
  pieces: [{ id: 1, noteInput: 'c d e d c', lyricsInput: '' }],
  variants: {
    defaultVariationId: 'roll',
    variations: [
      { id: 'roll', name: 'Lip roll', mode: 'silent', description: 'Keep the trill steady.' },
      { id: 'hum', name: 'Humming', mode: 'silent' },
      { id: 'r', name: 'Rolled R', mode: 'silent' },
      { id: 'i', name: 'Iiii', mode: 'custom', text: 'i i i i i' },
      { id: 'mi', name: 'Mi–me–ma–mo–mu', mode: 'custom', text: 'mi me ma mo mu' },
    ],
  },
}

test('migrates repeated syllables and rejects broken defaults', () => {
  const variations = choices({ variants: ['la', 'la'] })
  expect(variations.map((v) => v.name)).toEqual(['Original lyrics', 'la', 'la 2'])
  expect(variations[2].text).toBe('la')
  expect(() => validate({ variations, defaultVariationId: 'missing' })).toThrow()
})

test('edit and reopen a saved default', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/#exercise=1-2-3-4-5-4-3-2-1&variant=1')
  await expect(page.getByLabel('Sing with')).toHaveValue('1')
  await button('Edit').click()
  await page.getByRole('button', { name: /Variations/ }).click()
  await button('Add variation').click()
  await page.getByLabel('Variation name').fill('Humming')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await page.getByRole('radio', { name: 'Default Humming' }).check()
  await page.keyboard.press('Escape')
  await button('Save a copy').click()
  await page.getByRole('dialog').getByRole('textbox').first().fill('Morning')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await page.reload()
  await expect(page.locator('.variation-choice option:checked')).toContainText('Humming')
})

test('shared list skips removed rows, remembers shortcut and refreshes defaults', async ({ page }) => {
  let deleted = false
  await page.route('**/rest/v1/rpc/shared_list', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(deleted ? null : { name: 'Week one', members: [pattern, null, 'preset:sirens'] }),
    })
  )
  await page.goto('/#list=' + token)
  await page.getByRole('button', { name: 'Start practice' }).click()
  await expect(page.getByText('Keep the trill steady.')).toBeVisible()
  await page.getByLabel('Sing with').selectOption('3')
  await page.getByRole('button', { name: 'Next exercise' }).click()
  await expect(page.locator('main nav')).toContainText('3 / 3')
  await page.getByRole('button', { name: 'Back to Week one' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Exercises', exact: true }).click()
  pattern.variants.defaultVariationId = 'hum'
  await page.getByRole('button', { name: 'Week one' }).click()
  await page.getByRole('button', { name: 'Start practice' }).click()
  await expect(page.locator('.variation-choice option:checked')).toContainText('Humming')
  deleted = true
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('List unavailable')
  await page.getByRole('button', { name: 'Remove from this browser' }).click()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('sharedLists'))).toBe('[]')
})

test('teacher orders and shares a list', async ({ page, browser }) => {
  let saved: { name: string; members: string[]; id: string; share_id: string } | undefined
  let failOnce = true
  await page.route('**/auth/v1/token*', (route) =>
    route.fulfill({
      json: {
        access_token: 'test-token',
        refresh_token: 'test-refresh',
        expires_in: 3600,
        token_type: 'bearer',
        user: { id: 'teacher', email: 'teacher@example.org' },
      },
    })
  )
  await page.route('**/rest/v1/exercises*', (route) => route.fulfill({ json: [] }))
  await page.route('**/rest/v1/exercise_lists*', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: saved ? [saved] : [] })
    if (route.request().method() === 'DELETE') {
      saved = undefined
      return route.fulfill({ json: { id: '1' } })
    }
    if (failOnce) {
      failOnce = false
      return route.fulfill({ status: 400, json: { message: 'Save failed' } })
    }
    const body = route.request().postDataJSON()
    saved = { ...body, id: '1', share_id: token }
    return route.fulfill({ json: saved })
  })
  await page.goto('/?practice')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Sign in').click()
  await page.locator('#auth-email').fill('teacher@example.org')
  await page.locator('#auth-password').fill('test-password')
  await page.locator('button[type=submit]').click()
  await expect(page.getByText('teacher@example.org')).toBeVisible()
  await button('Exercises').click()
  await expect(button('Lists')).toHaveCount(0)
  await button('New list').click()
  await page.getByLabel('List name').fill('Warmups')
  await page.getByRole('checkbox', { name: /siren/i }).check()
  await page.getByRole('checkbox', { name: /chromatic/i }).check()
  await page.getByRole('button', { name: /Move up .*chromatic/i }).click()
  await button('Save list').click()
  await expect(page.getByRole('alert')).toContainText('Changes failed')
  await button('Save list').click()
  const link = page.getByLabel('List link')
  await expect(link).toHaveValue(new RegExp(token + '$'))
  expect(saved?.members).toEqual(['preset:chromatic', 'preset:sirens'])
  const student = await browser.newPage({ viewport: { width: 390, height: 844 } })
  try {
    await student.route('**/rest/v1/rpc/shared_list', (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(saved ? { name: saved.name, members: saved.members } : null),
      })
    )
    await student.goto(await link.inputValue())
    await student.getByRole('button', { name: 'Start practice' }).click()
    await expect(student.locator('h1')).toContainText('Chromatic')
    await page.getByRole('button', { name: /Move up .*Siren/i }).click()
    await button('Save list').click()
    await expect(link).toBeVisible()
    await student.reload()
    await student.getByRole('button', { name: 'Start practice' }).click()
    await expect(student.locator('h1')).toContainText('Siren')
    page.once('dialog', (dialog) => dialog.accept())
    await button('Delete list').click()
    await expect(button('New list')).toBeVisible()
    await student.reload()
    await expect(student.getByRole('alert')).toContainText('List unavailable')
  } finally {
    await student.close()
  }
})

test('list allows practice after retry with storage disabled', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('Storage disabled')
    }
  })
  let offline = true
  await page.route('**/rest/v1/rpc/shared_list', (route) =>
    offline
      ? route.fulfill({ status: 503, json: {} })
      : route.fulfill({ json: { name: 'Recovery', members: ['preset:sirens'] } })
  )
  await page.goto('/#list=' + token)
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
  offline = false
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText(/Bookmark this link/)).toBeVisible()
  await page.getByRole('button', { name: 'Start practice' }).click()
  await expect(page.locator('h1')).toContainText('Siren')
})

test('three-note pattern preserves the piece and shares an explicit variation', async ({ page }) => {
  await page.goto('/#exercise=1-2-3-2-1')
  await expect(page.locator('.variation-choice option:checked')).toContainText('Lip roll')
  await page.getByRole('button', { name: 'Next piece' }).click()
  await page.getByLabel('Sing with').selectOption({ label: 'Mi–me–ma–mo–mu' })
  await expect(page.getByRole('heading', { name: 'Piece 2' })).toBeVisible()
  await expect(page).toHaveURL(/variation=mi-me-ma/)
  await page.reload()
  await expect(page.locator('.variation-choice option:checked')).toContainText('Mi–me–ma')
  await page.goto('/#exercise=1-2-3-2-1&variation=removed')
  await expect(page.locator('.variation-choice option:checked')).toContainText('Lip roll')
})

test('unavailable members leave no playable destination', async ({ page }) => {
  await page.route('**/rest/v1/rpc/shared_list', (route) =>
    route.fulfill({ json: { name: 'Empty', members: [null, 'preset:removed'] } })
  )
  await page.goto('/#list=' + token)
  await expect(page.getByRole('button', { name: 'Start practice' })).toBeDisabled()
  await expect(page.getByRole('button', { name: /Exercise unavailable/ })).toHaveCount(2)
})
