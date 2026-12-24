import { expect, test } from '@playwright/test'

const ECRANS = { mobile: { width: 360, height: 780 }, bureau: { width: 1366, height: 860 } }
const PAGES = [['accueil', '/'], ['catalogue', '/catalogue'], ['fiche', '/produits/101'], ['panier', '/panier']]

async function remplirPanier(page) {
  await page.evaluate(() => localStorage.setItem('maisonchine_panier', JSON.stringify({ version: 1, lignes: [
    { produitId: 101, nom: 'Savon karité & vitamine E', prix: 2500, photoUrl: null, domaineId: 1, domaineNom: 'Cosmétique', categorieNom: 'Savons', quantite: 2, indisponible: false },
    { produitId: 115, nom: 'Eau de parfum signature', prix: 12000, photoUrl: null, domaineId: 1, domaineNom: 'Cosmétique', categorieNom: 'Parfums & brumes', quantite: 1, indisponible: false },
    { produitId: 112, nom: 'Huile corporelle nourrissante', prix: 5000, photoUrl: null, domaineId: 1, domaineNom: 'Cosmétique', categorieNom: 'Huiles & sérums', quantite: 1, indisponible: false },
  ] })))
}

for (const [ecran, taille] of Object.entries(ECRANS)) {
  for (const [nom, url] of PAGES) {
    test(`${ecran} : ${nom} sans debordement horizontal`, async ({ page }) => {
      await page.setViewportSize(taille)
      await page.goto('/')
      await remplirPanier(page)
      await page.goto(url)
      await expect(page.locator('h1').first()).toBeVisible()
      await page.waitForLoadState('networkidle')
      const largeur = await page.evaluate(() => document.documentElement.scrollWidth)
      expect(largeur).toBeLessThanOrEqual(taille.width)
      await page.screenshot({ path: `e2e/captures/${ecran}-${nom}.png`, fullPage: true })
    })
  }
}

test('mobile : le panneau de filtres s\'ouvre et se ferme', async ({ page }) => {
  await page.setViewportSize(ECRANS.mobile)
  await page.goto('/catalogue')
  const panneau = page.getByRole('complementary', { name: 'Filtres' })
  await expect(panneau).toBeHidden()
  await page.getByRole('button', { name: /^Filtres/ }).click()
  await expect(panneau).toBeVisible()
  await page.getByLabel('En stock uniquement').click()
  await expect(page.getByLabel('En stock uniquement')).toBeChecked()
  await page.screenshot({ path: 'e2e/captures/mobile-filtres.png' })
  await page.getByRole('button', { name: /^Voir \d+ produits/ }).click()
  await expect(panneau).toBeHidden()
  await expect(page.getByRole('button', { name: 'Filtres (1)' })).toBeVisible()
})
