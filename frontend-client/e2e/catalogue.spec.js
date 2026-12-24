import { expect, test } from '@playwright/test'
import { nettoyer, preparer, PRODUITS, RUPTURE, totalApi } from './donnees.js'

let d
test.beforeAll(async ({ request }) => { d = await preparer(request) })
test.afterAll(async ({ request }) => { await nettoyer(request, d) })

test('accueil : facade, une tuile par domaine actif, menant au catalogue filtre', async ({ page, request }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Fini les voyages en Chine/ })).toBeVisible()
  await expect(page.getByRole('img', { name: /Façade de l'immeuble Maison China/ })).toBeVisible()
  const domaines = (await (await request.get('http://localhost:8180/api/v1/catalogue')).json()).domaines
  const tuiles = page.locator('.tuile-domaine:not(.squelette)')
  await expect(tuiles).toHaveCount(domaines.length)
  await tuiles.filter({ hasText: 'Cosmétique' }).click()
  await expect(page).toHaveURL(/\/catalogue\?domaineId=1$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Cosmétique' })).toBeVisible()
  await expect(page.getByTestId('nombre-resultats')).toHaveText('17 produits')
  await page.getByRole('button', { name: 'Savons', exact: true }).click()
  await expect(page.getByTestId('nombre-resultats')).toHaveText('4 produits')
  await expect(page).toHaveURL(/categorieId=1/)
})

test('les produits du catalogue de lancement ont leur photo', async ({ page }) => {
  await page.goto('/catalogue?domaineId=1')
  await expect(page.getByTestId('nombre-resultats')).toHaveText('17 produits')
  const photos = page.locator('.carte-produit img.photo')
  await expect(photos).toHaveCount(17)
  await expect.poll(() => photos.evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 0))).toBe(true)
})

test('recherche depuis l\'en-tete', async ({ page, request }) => {
  const attendu = await totalApi(request, '&q=savon')
  expect(attendu).toBeGreaterThanOrEqual(4)
  await page.goto('/')
  await page.getByRole('searchbox', { name: 'Rechercher un produit' }).fill('savon')
  await page.getByRole('button', { name: 'Lancer la recherche' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Résultats pour « savon »')
  await expect(page.locator('.carte-produit')).toHaveCount(attendu)
})

test('filtres prix et stock, tri, effacement', async ({ page, request }) => {
  const total = await totalApi(request)
  await page.goto('/catalogue')
  await expect(page.getByTestId('nombre-resultats')).toHaveText(`${total} produits`)
  await page.getByLabel('En stock uniquement').click()
  await expect(page.getByLabel('En stock uniquement')).toBeChecked()
  await expect(page.getByTestId('nombre-resultats')).toHaveText(`${total - 1} produits`) // le beurre de karite est en rupture
  await page.getByLabel('Prix min').fill('4000')
  await page.getByLabel('Prix max').fill('5000')
  await page.getByLabel('Prix max').press('Enter')
  await expect(page).toHaveURL(/prixMin=4000.*prixMax=5000|prixMax=5000.*prixMin=4000/)
  await page.getByLabel('Trier par').selectOption('prix_asc')
  const prix = page.locator('.carte-prix')
  await expect(prix.first()).toHaveText('4 000 F CFA')
  await expect(prix.last()).toHaveText('5 000 F CFA')
  await expect(page.getByText(RUPTURE.nom)).toHaveCount(0)
  await page.getByRole('button', { name: 'Effacer les filtres' }).click()
  await expect(page.getByTestId('nombre-resultats')).toHaveText(`${total} produits`)
})

test('aucun resultat : message et retour au catalogue', async ({ page, request }) => {
  const total = await totalApi(request)
  await page.goto('/catalogue?q=introuvablexyz')
  await expect(page.getByText('Aucun produit ne correspond')).toBeVisible()
  await page.getByRole('button', { name: 'Voir tout le catalogue' }).click()
  await expect(page.getByTestId('nombre-resultats')).toHaveText(`${total} produits`)
})

test('pagination : le numero de page part a l\'API et dans l\'URL', async ({ page }) => {
  // Moins de 24 produits par page : on simule une 2e page pour verifier le cablage.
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
  await page.goto(`/produits/${RUPTURE.id}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(RUPTURE.nom)
  await expect(page.getByTestId('statut-stock')).toHaveText('Rupture de stock')
  await expect(page.getByRole('button', { name: 'Ajouter au panier' })).toBeDisabled()
  await expect(page.getByText('4 000 F CFA').first()).toBeVisible()
})

test('produit inexistant : page dediee', async ({ page }) => {
  await page.goto('/produits/999999')
  await expect(page.getByRole('heading', { name: "Ce produit n'est plus disponible" })).toBeVisible()
})

test('panier multi-domaines : recap par domaine, quantites, retrait, persistance', async ({ page }) => {
  const savon = PRODUITS.savonKarite
  await page.goto(`/produits/${savon.id}`)
  await expect(page.getByTestId('statut-stock')).toHaveText('En stock')
  await page.getByRole('button', { name: 'Augmenter la quantité' }).click()
  await page.getByRole('button', { name: 'Ajouter au panier' }).click()
  await expect(page.getByTestId('compteur-panier')).toHaveText('2')

  await page.goto('/catalogue?domaineId=1&categorieId=3') // Parfums & brumes
  await page.getByRole('button', { name: `Ajouter ${PRODUITS.parfum.nom} au panier` }).click()
  await page.goto(`/catalogue?domaineId=${d.domaine.id}`) // domaine de test
  await page.getByRole('button', { name: `Ajouter ${d.produit.nom} au panier` }).click()
  await expect(page.getByTestId('compteur-panier')).toHaveText('4')

  await page.getByRole('link', { name: /^Panier/ }).click()
  await expect(page.getByTestId('ligne-panier')).toHaveCount(3)
  const recap = page.getByTestId('recap-domaines').locator('li')
  await expect(recap).toHaveCount(2)
  await expect(recap.nth(0)).toContainText('Cosmétique')
  await expect(recap.nth(0)).toContainText('17 000 F CFA') // 2 x 2 500 + 12 000
  await expect(recap.nth(1)).toContainText(d.domaine.nom)
  await expect(page.getByTestId('total-panier')).toHaveText('24 000 F CFA')

  await page.getByRole('button', { name: 'Augmenter la quantité' }).nth(1).click() // 2 parfums
  await expect(page.getByTestId('total-panier')).toHaveText('36 000 F CFA')
  await page.getByRole('button', { name: `Retirer ${d.produit.nom} du panier` }).click()
  await expect(page.getByTestId('total-panier')).toHaveText('29 000 F CFA')
  await expect(recap).toHaveCount(1)
  await expect(page.getByRole('link', { name: 'Commander' })).toBeVisible()

  await page.reload()
  await expect(page.getByTestId('ligne-panier')).toHaveCount(2)
  await expect(page.getByTestId('total-panier')).toHaveText('29 000 F CFA')
  await expect(page.getByTestId('compteur-panier')).toHaveText('4')

  await page.getByRole('button', { name: 'Vider le panier' }).click()
  await expect(page.getByRole('heading', { name: 'Votre panier est vide' })).toBeVisible()
})

test('panier : un article passe en rupture est signale et sorti du total', async ({ page }) => {
  // Panier enregistre alors que le beurre de karite etait encore en stock, et le savon moins cher.
  await page.goto('/')
  await page.evaluate(([r, s]) => localStorage.setItem('maisonchine_panier', JSON.stringify({ version: 1, lignes: [
    { produitId: r.id, nom: r.nom, prix: r.prix, photoUrl: null, domaineId: 1, domaineNom: 'Cosmétique', categorieNom: 'Crèmes & laits corporels', quantite: 1, indisponible: false },
    { produitId: s.id, nom: s.nom, prix: 2000, photoUrl: null, domaineId: 1, domaineNom: 'Cosmétique', categorieNom: 'Savons', quantite: 1, indisponible: false },
  ] })), [RUPTURE, PRODUITS.savonKarite])
  await page.goto('/panier')
  await expect(page.getByText(/n'est plus disponible/)).toBeVisible()
  await expect(page.getByTestId('total-panier')).toHaveText('2 500 F CFA') // prix du savon remis a jour
})

async function capturerPied(page) {
  for (const [nom, largeur] of [['mobile', 360], ['bureau', 1366]]) {
    await page.setViewportSize({ width: largeur, height: 800 })
    await page.getByRole('contentinfo').screenshot({ path: `e2e/captures/${nom}-pied-de-page.png` })
  }
}

test('pied de page : adresse, telephone, copyright, 4 icones de reseaux sans lien', async ({ page }) => {
  for (const url of ['/', '/catalogue', '/panier']) {
    await page.goto(url)
    const pied = page.getByRole('contentinfo')
    await expect(pied).toContainText('Maison China, rue Mame Ndiaye Savon, Pikine, Dakar')
    await expect(pied.getByTestId('telephone-boutique')).toHaveText('+221 70 000 00 00')
    await expect(pied).toContainText(`© ${new Date().getFullYear()} Maison China`)
    const reseaux = pied.getByRole('list', { name: 'Réseaux sociaux' })
    for (const nom of ['TikTok', 'Instagram', 'WhatsApp', 'Facebook']) {
      await expect(reseaux.getByRole('img', { name: `${nom} (bientôt disponible)` })).toBeVisible()
    }
    // Liens pas encore connus : aucune URL inventee, rien de cliquable.
    await expect(reseaux.locator('a')).toHaveCount(0)
    await expect(pied.locator('a[href^="http"], a[href^="tel:"]')).toHaveCount(0)
  }
  await capturerPied(page)
})
