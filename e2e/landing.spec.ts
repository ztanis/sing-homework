import { expect, test } from '@playwright/test'
import { mockPiano } from './piano'

test('a visitor can sample the scale and return directly to practice', async ({ page }) => {
  await mockPiano(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sing with confidence.')
  await page.getByRole('button', { name: 'Play sample' }).click()
  await page.getByRole('button', { name: 'Stop sample' }).click()
  await page.getByRole('link', { name: 'Who it’s for' }).click()
  await expect(page.getByText(/Anyone with the link/)).toBeInViewport()
  await page.getByRole('link', { name: 'Start singing' }).last().click()
  await expect(page.locator('.vf-stavenote')).toHaveCount(9)
  await page.goto('/')
  await expect(page.locator('.vf-stavenote')).toHaveCount(9)
})

test('the mobile introduction fits in both languages', async ({ page }) => {
  await mockPiano(page)
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/')
  for (const locale of ['en', 'uk']) {
    await page.locator('header select').selectOption(locale)
    await expect(page.locator('.landing')).toHaveAttribute('lang', locale)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
  await page.getByRole('link', { name: 'Відкрити' }).click()
  await expect(page.locator('.vf-stavenote')).toHaveCount(9)
})
