import { expect, test } from '@playwright/test'
import { seConnecter } from './outils.js'

// Garde-fou : aucun defilement horizontal sur un telephone de 360 px.
for (const url of ['/catalogue', '/catalogue/domaines/1', '/catalogue/categories/1']) {
  test(`pas de debordement horizontal a 360 px : ${url}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 })
    await seConnecter(page, 'GERANT')
    await page.goto(url)
    await expect(page.locator('h1')).toBeVisible()
    const largeur = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(largeur).toBeLessThanOrEqual(360)
  })
}
