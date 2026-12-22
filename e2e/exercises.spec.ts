import { expect, test } from '@playwright/test'

test('open and close the exercises menu', async ({ page }) => {
  await page.goto('/')
  const open = page.getByRole('button', { name: 'Exercises', exact: true })
  await open.click()
  await page.getByRole('button', { name: 'Hide Exercises' }).click()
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
