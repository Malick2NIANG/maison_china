import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'

// Contre le VRAI backend (paiement simule, confirme tout de suite) et le catalogue de demo.
// Chaque passage cree de vraies commandes dans la base de dev.

const ENV = Object.fromEntries(
  readFileSync(fileURLToPath(new URL('../../.env', import.meta.url)), 'utf8')
    .split(/\r?\n/).filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
)

const ligne = (id, nom, prix, domaineId, domaineNom, categorieNom, quantite) =>
  ({ produitId: id, nom, prix, photoUrl: null, domaineId, domaineNom, categorieNom, quantite, indisponible: false })

async function remplirPanier(page) {
  await page.goto('/')
  await page.evaluate((lignes) => localStorage.setItem('maisonchine_panier', JSON.stringify({ version: 1, lignes })), [
    ligne(101, 'Savon karité & vitamine E', 2500, 1, 'Cosmétique', 'Savons', 2),
    ligne(115, 'Eau de parfum signature', 12000, 1, 'Cosmétique', 'Parfums & brumes', 1),
  ])
}

async function coordonnees(page) {
  await page.getByLabel('Nom complet').fill('Awa Diop (test e2e)')
  await page.getByLabel('Téléphone').fill('77 123 45 67')
}

test('livraison : panier -> commande -> confirmation -> suivi', async ({ page }) => {
  await remplirPanier(page)
  await page.goto('/panier')
  await page.getByRole('link', { name: 'Commander' }).click()
  await expect(page).toHaveURL(/\/commande$/)
  await expect(page.getByTestId('sous-total')).toHaveText('17 000 F CFA')
  await expect(page.getByTestId('frais')).toHaveText('1 500 F CFA')
  await expect(page.getByTestId('total-commande')).toHaveText('18 500 F CFA')

  await page.getByRole('button', { name: /^Payer/ }).click() // formulaire vide : refuse sans appel
  await expect(page.getByText("L'adresse de livraison est obligatoire.")).toBeVisible()
  await page.getByLabel('Adresse de livraison').fill('Pikine Icotaf, près de la pharmacie')
  await coordonnees(page)
  await page.getByLabel('Orange Money').check()
  await page.getByRole('button', { name: /^Payer 18/ }).click()

  await expect(page).toHaveURL(/\/commande\/confirmation\/\d+$/)
  await expect(page.getByRole('heading', { name: 'Merci, votre commande est enregistrée' })).toBeVisible()
  await expect(page.getByTestId('statut-commande')).toHaveText('Commande confirmée') // paiement simule
  await expect(page.getByTestId('total-confirme')).toHaveText('18 500 F CFA')
  await expect(page.getByTestId('jeton-suivi')).toHaveText(/^[A-Za-z0-9_-]{43}$/)
  await expect(page.getByTestId('compteur-panier')).toHaveCount(0) // panier vide

  await page.reload() // la confirmation se relit avec le jeton memorise
  await expect(page.getByTestId('total-confirme')).toHaveText('18 500 F CFA')

  await page.getByRole('link', { name: 'Suivre ma commande' }).click()
  await expect(page.getByTestId('statut-suivi')).toHaveText('Commande confirmée')
  await expect(page.locator('.frise li[aria-current="step"]')).toContainText('Commande confirmée')

  await page.goto('/panier')
  await expect(page.getByRole('heading', { name: 'Votre panier est vide' })).toBeVisible()
})

test('retrait : sans frais ni adresse ; le statut change cote boutique et se relit', async ({ page, request }) => {
  await remplirPanier(page)
  await page.goto('/commande')
  await page.getByLabel(/Retrait en boutique/).check()
  await expect(page.getByLabel('Adresse de livraison')).toHaveCount(0)
  await expect(page.getByTestId('frais')).toHaveText('Gratuit')
  await expect(page.getByTestId('total-commande')).toHaveText('17 000 F CFA')
  await coordonnees(page)
  await page.getByLabel('Wave').check()
  await page.getByRole('button', { name: /^Payer 17/ }).click()
  await expect(page.getByTestId('total-confirme')).toHaveText('17 000 F CFA')
  const id = Number((await page.getByTestId('numero-commande').textContent()).replace(/\D/g, ''))

  // La preparation passe la commande en preparation (API du personnel).
  const connexion = await request.post('http://localhost:8180/api/v1/auth/login', {
    data: { identifiant: 'preparation', motDePasse: ENV.APP_AUTH_SEED_PREPARATION_PASSWORD },
  })
  expect(connexion.ok()).toBeTruthy()
  const { jeton } = await connexion.json()
  const maj = await request.patch(`http://localhost:8180/api/v1/commandes/${id}/statut`, {
    headers: { Authorization: `Bearer ${jeton}` }, data: { statut: 'EN_PREPARATION' },
  })
  expect(maj.ok()).toBeTruthy()

  await page.getByRole('link', { name: 'Suivre ma commande' }).click()
  await expect(page.getByTestId('statut-suivi')).toHaveText('En préparation')
  await expect(page.locator('.frise li')).toHaveCount(5) // pas d'etape de livraison en retrait
})

test('lien de suivi ouvert sur un autre appareil ; mauvais code refuse', async ({ page, browser }) => {
  await remplirPanier(page)
  await page.goto('/commande')
  await page.getByLabel(/Retrait en boutique/).check()
  await coordonnees(page)
  await page.getByLabel('Carte bancaire').check()
  await page.getByRole('button', { name: /^Payer/ }).click()
  const jeton = await page.getByTestId('jeton-suivi').textContent()
  const id = (await page.getByTestId('numero-commande').textContent()).replace(/\D/g, '')

  const autre = await browser.newContext() // autre telephone : rien en memoire
  const p2 = await autre.newPage()
  await p2.goto(`/suivi/${id}#${jeton}`)
  await expect(p2.getByTestId('statut-suivi')).toHaveText('Commande confirmée')
  await expect(p2).toHaveURL(new RegExp(`/suivi/${id}$`)) // le code quitte la barre d'adresse
  await p2.goto('/suivi')
  await expect(p2.getByRole('link', { name: `Commande n° ${id}` })).toBeVisible() // memorise
  await autre.close()

  const intrus = await browser.newContext()
  const p3 = await intrus.newPage()
  await p3.goto(`/suivi/${id}`)
  await p3.getByLabel('Code de suivi').fill('A'.repeat(43))
  await p3.getByRole('button', { name: 'Suivre' }).click()
  await expect(p3.getByRole('heading', { name: 'Commande introuvable' })).toBeVisible()
  await intrus.close()
})

test('telephone invalide refuse avant envoi', async ({ page }) => {
  await remplirPanier(page)
  await page.goto('/commande')
  await page.getByLabel(/Retrait en boutique/).check()
  await page.getByLabel('Nom complet').fill('Test')
  await page.getByLabel('Téléphone').fill('12 34')
  await page.getByLabel('Wave').check()
  await page.getByRole('button', { name: /^Payer/ }).click()
  await expect(page.getByText('Numéro sénégalais invalide (ex : 77 123 45 67).')).toBeVisible()
  await expect(page).toHaveURL(/\/commande$/)
})

test('mobile 360 px : commande, confirmation et suivi sans debordement', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  const largeur = () => page.evaluate(() => document.documentElement.scrollWidth)
  await remplirPanier(page)
  await page.goto('/commande')
  await page.getByLabel('Adresse de livraison').fill('Pikine Icotaf')
  await coordonnees(page)
  await page.getByLabel('Mixx by Yas').check()
  expect(await largeur()).toBeLessThanOrEqual(360)
  await page.screenshot({ path: 'e2e/captures/mobile-commande.png', fullPage: true })
  await page.getByRole('button', { name: /^Payer/ }).click()
  await expect(page.getByTestId('jeton-suivi')).toBeVisible()
  expect(await largeur()).toBeLessThanOrEqual(360)
  await page.screenshot({ path: 'e2e/captures/mobile-confirmation.png', fullPage: true })
  await page.getByRole('link', { name: 'Suivre ma commande' }).click()
  await expect(page.getByTestId('statut-suivi')).toBeVisible()
  expect(await largeur()).toBeLessThanOrEqual(360)
  await page.screenshot({ path: 'e2e/captures/mobile-suivi.png', fullPage: true })
})

test('bureau : captures commande et suivi', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 860 })
  await remplirPanier(page)
  await page.goto('/commande')
  await page.getByLabel('Adresse de livraison').fill('Pikine Icotaf')
  await coordonnees(page)
  await page.getByLabel('Wave').check()
  await page.screenshot({ path: 'e2e/captures/bureau-commande.png', fullPage: true })
  await page.getByRole('button', { name: /^Payer/ }).click()
  await expect(page.getByTestId('jeton-suivi')).toBeVisible()
  await page.screenshot({ path: 'e2e/captures/bureau-confirmation.png', fullPage: true })
})
