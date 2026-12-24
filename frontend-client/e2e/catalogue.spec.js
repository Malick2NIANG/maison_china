import { expect, test } from '@playwright/test'

// Contre le VRAI backend et le catalogue de demonstration (profil dev) :
// 5 domaines, 13 produits visibles, produit 4 « Crème visage » en rupture.

test('accueil : une tuile par domaine actif, menant au catalogue filtre', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Fini les voyages en Chine/ })).toBeVisible()
  const tuiles = page.locator('.tuile-domaine:not(.squelette)')
  await expect(tuiles).toHaveCount(5)
  await tuiles.filter({ hasText: 'Cosmétique' }).click()
  await expect(page).toHaveURL(/\/catalogue\?domaineId=1$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Cosmétique' })).toBeVisible()
  await expect(page.getByTestId('nombre-resultats')).toHaveText('5 produits')
  await page.getByRole('button', { name: 'Savons', exact: true }).click()
  await expect(page.getByTestId('nombre-resultats')).toHaveText('2 produits')
  await expect(page).toHaveURL(/categorieId=1/)
})

test('recherche depuis l\'en-tete', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('searchbox', { name: 'Rechercher un produit' }).fill('savon')
  await page.getByRole('button', { name: 'Lancer la recherche' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Résultats pour « savon »')
  await expect(page.locator('.carte-produit')).toHaveCount(2)
})

test('filtres prix et stock, tri, effacement', async ({ page }) => {
  await page.goto('/catalogue')
  await expect(page.getByTestId('nombre-resultats')).toHaveText('13 produits')
  await page.getByLabel('En stock uniquement').click()
  await expect(page.getByLabel('En stock uniquement')).toBeChecked()
  await expect(page.getByTestId('nombre-resultats')).toHaveText('12 produits')
  await page.getByLabel('Prix min').fill('10000')
  await page.getByLabel('Prix max').fill('20000')
  await page.getByLabel('Prix max').press('Enter')
  await expect(page).toHaveURL(/prixMin=10000.*prixMax=20000|prixMax=20000.*prixMin=10000/)
  await page.getByLabel('Trier par').selectOption('prix_asc')
  const prix = page.locator('.carte-prix')
  await expect(prix.first()).toHaveText('12 000 F CFA')
  await expect(prix.last()).toHaveText('20 000 F CFA')
  await page.getByRole('button', { name: 'Effacer les filtres' }).click()
  await expect(page.getByTestId('nombre-resultats')).toHaveText('13 produits')
})

test('aucun resultat : message et retour au catalogue', async ({ page }) => {
  await page.goto('/catalogue?q=introuvablexyz')
  await expect(page.getByText('Aucun produit ne correspond')).toBeVisible()
  await page.getByRole('button', { name: 'Voir tout le catalogue' }).click()
  await expect(page.getByTestId('nombre-resultats')).toHaveText('13 produits')
})

test('pagination : le numero de page part a l\'API et dans l\'URL', async ({ page }) => {
  // 13 produits de demo < 24 par page : on simule une 2e page pour verifier le cablage.
  const pagesDemandees = []
  await page.route('**/api/v1/produits?*', async (route) => {
    const url = new URL(route.request().url())
    pagesDemandees.push(url.searchParams.get('page') ?? '0')
    try {
      const reponse = await route.fetch()
      const corps = await reponse.json()
      await route.fulfill({ response: reponse, json: { ...corps, totalPages: 2 } })
    } catch {
      // requete annulee par l'app (double montage StrictMode, changement de filtre) : rien a faire
    }
  })
  await page.goto('/catalogue')
  await expect(page.getByText('Page 1 sur 2')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Précédent' })).toBeDisabled()
  await page.getByRole('button', { name: 'Suivant' }).click()
  await expect(page).toHaveURL(/page=1/)
  await expect(page.getByText('Page 2 sur 2')).toBeVisible()
  expect(pagesDemandees).toContain('1')
})

test('fiche produit en rupture : statut affiche, ajout impossible', async ({ page }) => {
  await page.goto('/produits/4')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Crème visage hydratante 50 ml')
  await expect(page.getByTestId('statut-stock')).toHaveText('Rupture de stock')
  await expect(page.getByRole('button', { name: 'Ajouter au panier' })).toBeDisabled()
  await expect(page.getByText('9 000 F CFA').first()).toBeVisible()
})

test('produit inexistant : page dediee', async ({ page }) => {
  await page.goto('/produits/999999')
  await expect(page.getByRole('heading', { name: "Ce produit n'est plus disponible" })).toBeVisible()
})

test('panier multi-domaines : recap par domaine, quantites, retrait, persistance', async ({ page }) => {
  await page.goto('/produits/1') // Savon au karite, 2 500 — Cosmetique
  await expect(page.getByTestId('statut-stock')).toHaveText('En stock')
  await page.getByRole('button', { name: 'Augmenter la quantité' }).click()
  await page.getByRole('button', { name: 'Ajouter au panier' }).click()
  await expect(page.getByTestId('compteur-panier')).toHaveText('2')

  await page.goto('/catalogue?domaineId=5') // Accessoires
  await page.getByRole('button', { name: 'Ajouter Montre acier femme au panier' }).click()
  await page.goto('/catalogue?domaineId=2') // Habillement
  await page.getByRole('button', { name: 'Ajouter Chemise lin homme - taille L au panier' }).click()
  await expect(page.getByTestId('compteur-panier')).toHaveText('4')

  await page.getByRole('link', { name: /^Panier/ }).click()
  await expect(page.getByTestId('ligne-panier')).toHaveCount(3)
  const recap = page.getByTestId('recap-domaines').locator('li')
  await expect(recap).toHaveCount(3)
  await expect(recap.nth(0)).toContainText('Cosmétique')
  await expect(recap.nth(0)).toContainText('5 000 F CFA')
  await expect(page.getByTestId('total-panier')).toHaveText('50 000 F CFA')

  await page.getByRole('button', { name: 'Augmenter la quantité' }).nth(1).click() // 2 montres
  await expect(page.getByTestId('total-panier')).toHaveText('80 000 F CFA')
  await page.getByRole('button', { name: 'Retirer Chemise lin homme - taille L du panier' }).click()
  await expect(page.getByTestId('total-panier')).toHaveText('65 000 F CFA')
  await expect(recap).toHaveCount(2)
  await expect(page.getByRole('button', { name: /Commander/ })).toBeDisabled()

  await page.reload()
  await expect(page.getByTestId('ligne-panier')).toHaveCount(2)
  await expect(page.getByTestId('total-panier')).toHaveText('65 000 F CFA')
  await expect(page.getByTestId('compteur-panier')).toHaveText('4')

  await page.getByRole('button', { name: 'Vider le panier' }).click()
  await expect(page.getByRole('heading', { name: 'Votre panier est vide' })).toBeVisible()
})

test('panier : un article passe en rupture est signale et sorti du total', async ({ page }) => {
  // Panier enregistre alors que la creme etait encore en stock.
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('maisonchine_panier', JSON.stringify({ version: 1, lignes: [
    { produitId: 4, nom: 'Crème visage hydratante 50 ml', prix: 9000, photoUrl: null, domaineId: 1, domaineNom: 'Cosmétique', categorieNom: 'Crèmes et laits', quantite: 1, indisponible: false },
    { produitId: 1, nom: 'Savon au karité 200 g', prix: 2000, photoUrl: null, domaineId: 1, domaineNom: 'Cosmétique', categorieNom: 'Savons', quantite: 1, indisponible: false },
  ] })))
  await page.goto('/panier')
  await expect(page.getByText(/n'est plus disponible/)).toBeVisible()
  await expect(page.getByTestId('total-panier')).toHaveText('2 500 F CFA') // prix du savon remis a jour
})
