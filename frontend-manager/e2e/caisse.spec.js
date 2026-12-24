import { expect, test } from '@playwright/test'
import { COMPTES, seConnecter } from './outils.js'

// Caisse du Vendeur contre le VRAI backend : vente au comptoir remise sur place
// (option A). Produits du catalogue de lancement : 1020 Collier fantaisie dore
// (3 000), 101 Savon karite & vitamine E (2 500), 1023 Ceinture (mise en rupture).
const API = 'http://localhost:8180/api/v1'
const RUPTURE = 1023

async function jeton(request, role) {
  const [identifiant, motDePasse] = COMPTES[role]
  return (await (await request.post(`${API}/auth/login`, { data: { identifiant, motDePasse } })).json()).jeton
}

const detail = async (request, id) => (await (await request.get(`${API}/commandes/${id}`, {
  headers: { Authorization: `Bearer ${await jeton(request, 'MANAGER')}` },
})).json())

async function numeroVente(page) {
  const titre = await page.getByRole('region', { name: 'Reçu' }).getByRole('heading', { level: 2 }).textContent()
  return Number(titre.replace(/\D/g, ''))
}

test('vente en especes : panier, encaissement, recu, commande RETIREE', async ({ page, request }) => {
  await seConnecter(page, 'VENDEUR')
  await expect(page).toHaveURL('/caisse')

  const produits = page.getByRole('region', { name: 'Catalogue' }).getByRole('listitem')
  await page.getByRole('searchbox', { name: 'Rechercher un produit' }).fill('collier')
  await expect(produits).toHaveCount(1) // recherche appliquee (anti-rebond de 250 ms)
  const ajouterCollier = page.getByRole('button', { name: 'Ajouter Collier fantaisie doré' })
  await ajouterCollier.click()
  await ajouterCollier.click()
  await page.getByRole('searchbox', { name: 'Rechercher un produit' }).fill('karité & vitamine')
  await expect(produits).toHaveCount(1)
  await page.getByRole('button', { name: 'Ajouter Savon karité & vitamine E' }).click()

  const panier = page.getByRole('region', { name: 'Panier' })
  await expect(panier.getByRole('radio', { name: 'Espèces' })).toBeChecked()
  await page.screenshot({ path: 'test-results/captures/10-caisse-bureau.png', fullPage: true })
  await panier.getByRole('button', { name: /^Encaisser 8/ }).click()

  const recu = page.getByRole('region', { name: 'Reçu' })
  await expect(recu.getByRole('status')).toHaveText(/articles remis au client/)
  await expect(recu).toContainText('2 × Collier fantaisie doré')
  await expect(recu).toContainText('1 × Savon karité & vitamine E')
  await expect(recu).toContainText('Payé : Espèces')
  await page.screenshot({ path: 'test-results/captures/11-caisse-recu-bureau.png', fullPage: true })

  const c = await detail(request, await numeroVente(page))
  expect(c).toMatchObject({ canal: 'COMPTOIR', mode: 'RETRAIT', statut: 'RETIREE', statutPaiement: 'PAYE', moyenPaiement: 'ESPECES', total: 8500, creePar: 'vendeur' })
  expect(c.historique.map((h) => h.statut)).toEqual(['CREEE', 'PAYEE', 'RETIREE'])
  expect(c.historique.at(-1)).toMatchObject({ acteur: 'vendeur', role: 'VENDEUR' })

  await recu.getByRole('button', { name: 'Nouvelle vente' }).click()
  await expect(page.getByRole('region', { name: 'Panier' })).toContainText('Ajoutez des produits')
})

test('un produit en rupture est visible mais ne peut pas etre ajoute', async ({ page, request }) => {
  const h = { Authorization: `Bearer ${await jeton(request, 'VENDEUR')}` }
  await request.patch(`${API}/produits/${RUPTURE}/disponibilite`, { headers: h, data: { disponible: false } })
  try {
    await seConnecter(page, 'VENDEUR')
    await page.getByRole('searchbox', { name: 'Rechercher un produit' }).fill('ceinture')
    const ligne = page.getByRole('listitem').filter({ hasText: 'Ceinture cuir synthétique' })
    await expect(ligne).toContainText('Rupture')
    await expect(ligne.getByRole('button')).toHaveCount(0)
  } finally {
    await request.patch(`${API}/produits/${RUPTURE}/disponibilite`, { headers: h, data: { disponible: true } })
  }
})

test.describe('mobile 360 px', () => {
  test.use({ viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true })

  test('barre du panier, panneau plein ecran, recu sans debordement', async ({ page, request }) => {
    await seConnecter(page, 'VENDEUR')
    await page.getByRole('searchbox', { name: 'Rechercher un produit' }).fill('collier')
    await expect(page.getByRole('region', { name: 'Catalogue' }).getByRole('listitem')).toHaveCount(1)
    await page.getByRole('button', { name: 'Ajouter Collier fantaisie doré' }).click()
    await page.screenshot({ path: 'test-results/captures/12-caisse-mobile.png' })

    await expect(page.getByText(/1 article · 3\s000 F CFA/)).toBeVisible()
    await page.getByRole('button', { name: 'Voir le panier' }).click()
    const panier = page.getByRole('region', { name: 'Panier' })
    await expect(panier).toBeInViewport()
    await page.screenshot({ path: 'test-results/captures/13-caisse-mobile-panier.png' })
    await panier.getByRole('button', { name: /^Encaisser 3/ }).click()

    await expect(page.getByRole('region', { name: 'Reçu' })).toBeVisible()
    await page.screenshot({ path: 'test-results/captures/14-caisse-mobile-recu.png', fullPage: true })
    const largeur = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(largeur).toBeLessThanOrEqual(360)
    expect((await detail(request, await numeroVente(page))).statut).toBe('RETIREE')
  })
})
