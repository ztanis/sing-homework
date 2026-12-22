import { expect, test } from '@playwright/test'

test('open and close the exercises menu', async ({ page }) => {
  await page.goto('/')
  const open = page.getByRole('button', { name: 'Exercises', exact: true })
  await open.click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(open).toBeVisible()
})

test('JSON tools follow the development flag independently of practice links', async ({ page }) => {
  const enabled = process.env.export_import_enabled === 'true'
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await button('Exercises').click()
  await expect(button('Import')).toHaveCount(enabled ? 1 : 0)
  await expect(page.locator('input[type=file]')).toHaveCount(enabled ? 1 : 0)
  await page.keyboard.press('Escape')
  await button('Share').click()
  await expect(button('Copy practice link')).toBeVisible()
  await expect(button('Download exercise (.json)')).toHaveCount(enabled ? 1 : 0)
  await expect(page.getByText(/Send this file/)).toHaveCount(enabled ? 1 : 0)
})

test('mobile library keeps navigation visible and searches across tabs', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => {
    localStorage.setItem(
      'exercises',
      JSON.stringify(
        Array.from({ length: 300 }, (_, i) => ({
          id: String(i + 1),
          name: 'Warmup ' + i,
          source: 'memory',
          pieces: [{ id: 1, noteInput: 'c', lyricsInput: '' }],
        }))
      )
    )
  })
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Exercises').click()
  await button('Warmup 299').scrollIntoViewIfNeeded()
  const search = page.getByRole('searchbox')
  await expect(search).toBeInViewport()
  await expect(button('Presets')).toBeInViewport()
  await expect(button('Warmup 299')).toHaveText('Warmup 299')
  await button('Actions for Warmup 299').click()
  await expect(button('Delete')).toBeVisible()
  await page.keyboard.press('Escape')
  await button('Presets').click()
  await search.fill('warmup 299')
  await expect(button('Warmup 299')).toBeInViewport()
  await search.fill('1-2-3-4-5-4-3-2-1')
  await expect(page.getByRole('button', { name: /Five-note/ })).toBeVisible()
  await search.clear()
  await page.keyboard.press('Escape')
  await button('Exercises').click()
  await expect(button('Presets')).toHaveAttribute('aria-pressed', 'true')
})
