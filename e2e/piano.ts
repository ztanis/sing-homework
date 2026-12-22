import type { Page } from '@playwright/test'

// Short silent WAV keeps sequencing tests independent of the piano sample CDN.
export async function mockPiano(page: Page) {
  const sample = Buffer.alloc(1644)
  sample.write('RIFF')
  sample.writeUInt32LE(sample.length - 8, 4)
  sample.write('WAVEfmt ', 8)
  sample.writeUInt32LE(16, 16)
  sample.writeUInt16LE(1, 20)
  sample.writeUInt16LE(1, 22)
  sample.writeUInt32LE(8000, 24)
  sample.writeUInt32LE(16000, 28)
  sample.writeUInt16LE(2, 32)
  sample.writeUInt16LE(16, 34)
  sample.write('data', 36)
  sample.writeUInt32LE(sample.length - 44, 40)
  await page.route('https://tonejs.github.io/**', (route) =>
    route.fulfill({
      contentType: 'audio/wav',
      headers: { 'access-control-allow-origin': '*' },
      body: sample,
    })
  )
}
