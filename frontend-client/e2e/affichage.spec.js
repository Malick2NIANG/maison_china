import { expect, test } from '@playwright/test'

const ECRANS = { mobile: { width: 360, height: 780 }, bureau: { width: 1366, height: 860 } }
const PAGES = [['accueil', '/'], ['catalogue', '/catalogue'], ['fiche', '/produits/1'], ['rupture', '/produits/4'], ['panier', '/panier']]

async function remplirPanier(page) {
  await page.evaluate(() => localStorage.setItem('maisonchine_panier', JSON.stringify({ version: 1, lignes: [
    { produitId: 1, nom: 'Savon au karité 200 g', prix: 2500, photoUrl: null, domaineId: 1, domaineNom: 'Cosmétique', categorieNom: 'Savons', quantite: 2, indisponible: false },
    { produitId: 13, nom: 'Montre acier femme', prix: 30000, photoUrl: null, domaineId: 5, domaineNom: 'Accessoires', categorieNom: 'Montres', quantite: 1, indisponible: false },
    { produitId: 11, nom: 'Mixeur blender 1,5 L', prix: 22000, photoUrl: null, domaineId: 4, domaineNom: 'Maison', categorieNom: 'Cuisine', quantite: 1, indisponible: false },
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
  await page.getByRole('button', { name: /^Voir 12 produits/ }).click()
  await expect(panneau).toBeHidden()
  await expect(page.getByRole('button', { name: 'Filtres (1)' })).toBeVisible()
})
