import { expect, test } from '@playwright/test'

test('open and close the exercises menu', async ({ page }) => {
  await page.goto('/')
  const open = page.getByRole('button', { name: 'Exercises', exact: true })
  await open.click()
  await page.getByRole('button', { name: 'Hide Exercises' }).click()
  await expect(open).toBeVisible()
})
