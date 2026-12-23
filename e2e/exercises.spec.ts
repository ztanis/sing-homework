import { expect, test } from '@playwright/test'

test('open and close the exercises menu', async ({ page }) => {
  await page.goto('/?practice')
  const open = page.getByRole('button', { name: 'Exercises', exact: true })
  await open.click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(open).toBeVisible()
})

test('daily warm-up offers six sounds in order and keeps the rest of the library accessible', async ({ page }) => {
  await page.goto('/#exercise=1-2-3-4-5-4-3-2-1&speed=0.75')
  const library = page.getByRole('button', { name: 'Exercises', exact: true })
  await library.click()
  await expect(page.getByRole('heading', { name: 'Daily warm-up' })).toBeVisible()
  const steps = page.getByRole('dialog').locator('ol button')
  await expect(steps).toHaveText([
    /Three-note scale.*Humming/,
    /Siren.*Lip roll/,
    /Repeated notes.*Ma/,
    /Five-note scale.*La/,
    /Major triad.*Humming/,
    /Descending steps.*Sol–fa–mi–re–do/,
  ])
  await steps.first().click()
  await expect(page.locator('.variation-choice option:checked')).toHaveText('Humming')
  await expect(page).toHaveURL(/variation=hum&speed=0.75/)
  await expect(page.getByRole('button', { name: 'Share' })).toBeEnabled()
  await library.click()
  const chromatic = page.getByRole('button', { name: 'Chromatic Scale' })
  await expect(chromatic).toBeHidden()
  await page.getByText('More exercises').click()
  await chromatic.click()
  await expect(page.locator('h1')).toHaveText('Chromatic Scale')
  await library.click()
  await expect(chromatic).toBeVisible()
})

test('the YouTube link follows the selected sound and language and disappears without a match', async ({ page }) => {
  await page.goto('/#exercise=1-2-3-4-5-4-3-2-1')
  const video = page.getByRole('link', { name: /YouTube/ })
  await expect(video).toHaveAttribute('href', 'https://www.youtube.com/watch?v=d9aKmDCxd6M&t=294s')
  await expect(video).toHaveAttribute('target', '_blank')
  await expect(video).toHaveAttribute('rel', /noopener/)
  await page.getByLabel('Sing with').selectOption({ label: 'La' })
  await expect(video).toHaveAttribute('href', 'https://www.youtube.com/watch?v=VYUauRH5q84&t=32s')
  await page.getByLabel('Language').selectOption('uk')
  await expect(video).toHaveAccessibleName('Дивитися на YouTube')
  await expect(video).toHaveAttribute('href', /VYUauRH5q84&t=32s$/)
  await page.locator('.variation-choice select').selectOption({ label: 'Ла–ра' })
  await expect(video).toHaveCount(0)
  await page.goto('/#exercise=1-2-3-2-1&variation=iiii')
  await expect(video).toHaveAccessibleName(/Вправа 3/)
})

test('changing a sound in the editor drops its old demonstration', async ({ page }) => {
  await page.goto('/#exercise=1-2-3-4-5-4-3-2-1&variation=original')
  const video = page.getByRole('link', { name: /YouTube/ })
  await expect(video).toBeVisible()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByRole('button', { name: /Variations/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Edit' }).first().click()
  await dialog.getByLabel('Variation name').fill('Ba')
  await dialog.getByRole('textbox', { name: 'Syllables', exact: true }).fill('ba ba ba ba ba ba ba ba ba')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Practice', exact: true }).click()
  await expect(page.locator('.variation-choice option:checked')).toHaveText('Ba')
  await expect(video).toHaveCount(0)
})

test('JSON tools follow the development flag independently of practice links', async ({ page }) => {
  const enabled = process.env.export_import_enabled === 'true'
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/?practice')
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
  await page.goto('/?practice')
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

test('preset language follows the singer while a saved copy keeps its text', async ({ page }) => {
  await page.goto('/#exercise=1-2-3-2-1&variation=mi-me-ma')
  const language = page.getByRole('combobox', { name: /Language|Мова/ })
  const title = page.locator('h1')
  const choice = page.locator('.variation-choice option:checked')
  await page.getByRole('button', { name: 'Next piece' }).click()
  await language.selectOption('uk')
  await expect(title).toContainText('Три ступені гами')
  await expect(page.locator('.banner')).toContainText('Початковий рівень')
  await expect(choice).toContainText('Мі–ме–ма–мо–му')
  await expect(page.locator('.variation-choice')).toContainText('Зберігайте рівне звучання')
  await expect(page.locator('#score')).toHaveAttribute('aria-label', /^c#4 .*мі ме ма мо му$/)
  await expect(page).toHaveURL(/variation=mi-me-ma/)
  await page.reload()
  await expect(choice).toContainText('Мі–ме–ма–мо–му')
  await page.getByRole('button', { name: 'Редагувати', exact: true }).click()
  await page.getByRole('button', { name: 'Зберегти копію' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Зберегти копію' }).click()
  await language.selectOption('en')
  await expect(title).toContainText('Три ступені гами')
  await expect(choice).toContainText('Мі–ме–ма–мо–му')
  await page.reload()
  await expect(title).toContainText('Три ступені гами')
  await page.getByRole('button', { name: 'Exercises', exact: true }).click()
  await page.getByRole('button', { name: 'Presets', exact: true }).click()
  await page.getByRole('searchbox').fill('Три ступені')
  await page.getByRole('button', { name: /Three-note scale/ }).click()
  await expect(title).toContainText('Three-note scale')
  await expect(choice).toContainText('Lip roll')
})

test('changing language preserves a modified preset draft', async ({ page }) => {
  await page.goto('/#exercise=chromatic')
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.locator('#notes').fill('d f a')
  await page.getByLabel('Language').selectOption('uk')
  await expect(page.locator('h1')).toHaveText('Chromatic Scale')
  await expect(page.locator('#notes')).toHaveValue('d f a')
  await page.reload()
  await expect(page.locator('h1')).toHaveText('Chromatic Scale')
  await expect(page.locator('#score')).toHaveAttribute('aria-label', /^d4 f4 a4 /)
})

test('triad lyrics and empty library tabs follow the current language and content', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('libraryTab', 'lists'))
  await page.goto('/#exercise=1-3-5-3-1&variation=legacy-1')
  await expect(page.locator('.variation-choice strong')).toHaveText('Humming')
  await expect(page.locator('.variation-choice option')).toHaveCount(0)
  await page.getByLabel('Language').selectOption('uk')
  await expect(page.locator('.banner')).toContainText('Стандартні')
  await expect(page.locator('.variation-choice option')).toHaveText([/Спів/, /Моя мама/, /А твій тато/])
  await page.getByRole('button', { name: 'Вправи', exact: true }).click()
  await expect(page.locator('.library-tabs button')).toHaveText(['Стандартні'])
  await expect(page.locator('.library-tabs button')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Додати вправу' })).toHaveText('Додати')
})
