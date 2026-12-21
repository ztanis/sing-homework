import { expect, test, type Page } from '@playwright/test'

async function checkControls(page: Page) {
  const clipped = await page.evaluate(() => {
    const failures: string[] = []
    if (document.documentElement.scrollWidth > innerWidth) failures.push('page')
    for (const control of document.querySelectorAll('button, input, select, textarea, h2')) {
      const rect = control.getBoundingClientRect()
      if (!rect.width) continue
      let left = 0
      let right = innerWidth
      for (let parent = control.parentElement; parent; parent = parent.parentElement) {
        if (getComputedStyle(parent).overflowX === 'visible') continue
        const bounds = parent.getBoundingClientRect()
        left = Math.max(left, bounds.left)
        right = Math.min(right, bounds.right)
      }
      // Editable text can scroll inside a fully visible field.
      const labelClipped = control.matches('button, h2') && control.scrollWidth > control.clientWidth + 1
      if (rect.left < left - 1 || rect.right > right + 1 || labelClipped) {
        failures.push(control.textContent?.trim() || control.tagName)
      }
    }
    return failures
  })
  expect(clipped).toEqual([])
}

for (const locale of ['en', 'uk']) {
  for (const width of [320, 390, 768]) {
    test(`controls fit at ${width}px in ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.addInitScript(lang => localStorage.setItem('locale', lang), locale)
      await page.goto('/')
      await expect(page.locator('h2')).toBeVisible()
      const title = 'LongTitle'.repeat(12)
      await page.evaluate(name => {
        const exercise = JSON.parse(localStorage.getItem('currentExercise')!)
        localStorage.setItem('currentExercise', JSON.stringify({ ...exercise, name }))
      }, title)
      await page.goto('/')
      await expect(page.locator('h2')).toHaveText(title)
      const button = (name: string) => page.getByRole('button', { name, exact: true }).first()
      await button(locale === 'en' ? 'Menu' : 'Меню').click()
      await expect(page.locator('header select')).toBeVisible()
      await button('+').click()
      await expect(button(locale === 'en' ? 'Reset' : 'Скинути')).toBeVisible()
      await checkControls(page)
      if (width === 320) {
        const staff = page.locator('.staff svg').first()
        expect(await staff.evaluate(svg => {
          const viewport = svg.parentElement!
          viewport.scrollLeft = viewport.scrollWidth
          return viewport.scrollLeft > 0 && svg.getBoundingClientRect().right <= viewport.getBoundingClientRect().right + 1
        })).toBe(true)
      }
      await button(locale === 'en' ? 'Collapse' : 'Згорнути').click()
      await checkControls(page)
      await button(locale === 'en' ? 'Edit' : 'Редагувати').click()
      await expect(button(locale === 'en' ? 'Copy' : 'Копіювати')).toBeVisible()
      await button(locale === 'en' ? 'Exercises' : 'Вправи').click()
      await checkControls(page)
    })
  }
}
