import { expect, test } from '@playwright/test'
import { COMPTES, PNG, seConnecter } from './outils.js'

test('la Gerante fait vivre son catalogue de bout en bout', async ({ page }) => {
  const suffixe = String(Date.now() % 1e6)
  const domaine = `Bijoux ${suffixe}`
  const produit = `Collier perles ${suffixe}`
  await seConnecter(page, 'GERANT')
  await expect(page.getByRole('heading', { name: 'Catalogue — Domaines' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Cosmétique', exact: true })).toBeVisible()
  await page.screenshot({ path: 'test-results/captures/01-domaines.png', fullPage: true })

  // Creer un domaine
  await page.getByRole('button', { name: '+ Nouveau domaine' }).click()
  await page.getByLabel('Nom *').fill(domaine)
  await page.getByLabel('Description').fill('Colliers, bracelets, boucles d\'oreilles')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Domaine créé')).toBeVisible()

  // Doublon (casse / accents ignores) : erreur sur le champ nom
  await page.getByRole('button', { name: '+ Nouveau domaine' }).click()
  await page.getByLabel('Nom *').fill('COSMETIQUE')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByRole('dialog').getByText(/porte déjà ce nom/)).toBeVisible()
  await page.getByRole('button', { name: 'Annuler' }).click()

  // Creer une categorie dans ce domaine
  await page.getByRole('link', { name: domaine }).click()
  await expect(page.getByText('Aucune catégorie dans ce domaine')).toBeVisible()
  await page.getByRole('button', { name: '+ Nouvelle catégorie' }).click()
  await page.getByLabel('Nom *').fill('Colliers')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Catégorie créée')).toBeVisible()

  // Creer un produit avec photo
  await page.getByRole('link', { name: 'Colliers' }).click()
  await page.getByRole('button', { name: '+ Nouveau produit' }).click()
  await page.getByLabel('Nom *').fill(produit)
  await page.getByLabel('Prix (F CFA) *').fill('0')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Prix en F CFA, nombre entier supérieur à 0')).toBeVisible()
  await page.getByLabel('Prix (F CFA) *').fill('12500')
  await page.getByTestId('champ-photo').setInputFiles({ name: 'collier.png', mimeType: 'image/png', buffer: PNG })
  await expect(page.getByAltText('Photo du produit')).toBeVisible()
  await page.screenshot({ path: 'test-results/captures/02-formulaire-produit.png' })
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Produit créé')).toBeVisible()
  const ligne = page.getByRole('row', { name: new RegExp(produit) })
  await expect(ligne).toContainText('12 500 F CFA')
  await expect(ligne.locator('img.vignette')).toBeVisible()

  // Rupture puis disponible
  await ligne.getByRole('button', { name: 'Disponible' }).click()
  await expect(ligne.getByRole('button', { name: 'Rupture' })).toBeVisible()
  await ligne.getByRole('button', { name: 'Rupture' }).click()
  await expect(ligne.getByRole('button', { name: 'Disponible' })).toBeVisible()

  // Modifier le prix
  await ligne.getByRole('button', { name: 'Modifier' }).click()
  await page.getByLabel('Prix (F CFA) *').fill('11000')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(ligne).toContainText('11 000 F CFA')
  await page.screenshot({ path: 'test-results/captures/03-produits.png', fullPage: true })

  // Archiver le domaine : avertissement de cascade + case obligatoire
  await page.getByRole('link', { name: 'Domaines' }).click()
  const ligneDomaine = page.getByRole('row', { name: new RegExp(domaine) })
  await ligneDomaine.getByRole('button', { name: 'Archiver' }).click()
  const fenetre = page.getByRole('dialog')
  await expect(fenetre).toContainText('masque aussi TOUT son contenu (1 catégorie et 1 produit)')
  await page.screenshot({ path: 'test-results/captures/04-avertissement-archivage.png' })
  await expect(fenetre.getByRole('button', { name: 'Confirmer' })).toBeDisabled()
  await fenetre.getByLabel(/tout le contenu sera masqué/).check()
  await fenetre.getByRole('button', { name: 'Confirmer' }).click()
  await expect(page.getByText('Statut du domaine mis à jour')).toBeVisible()
  await expect(page.getByRole('row', { name: new RegExp(domaine) })).toHaveCount(0)

  // Le contenu n'est plus visible cote client (API publique)
  const publique = await (await page.request.get(`http://localhost:8180/api/v1/produits?q=${encodeURIComponent(produit)}`)).json()
  expect(publique.totalElements).toBe(0)

  // Retrouver puis restaurer
  await page.getByLabel('Afficher les archivés').check()
  await page.getByRole('row', { name: new RegExp(domaine) }).getByRole('button', { name: 'Restaurer' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmer' }).click()
  await expect(page.getByRole('row', { name: new RegExp(domaine) })).toContainText('Actif')
  const apres = await (await page.request.get(`http://localhost:8180/api/v1/produits?q=${encodeURIComponent(produit)}`)).json()
  expect(apres.totalElements).toBe(1)

  // Nettoyage : le domaine de test est archive pour ne pas polluer le catalogue de demo.
  const api = 'http://localhost:8180/api/v1'
  const jeton = (await (await page.request.post(`${api}/auth/login`, { data: { identifiant: COMPTES.GERANT[0], motDePasse: COMPTES.GERANT[1] } })).json()).jeton
  const domaines = await (await page.request.get(`${api}/domaines`, { headers: { Authorization: `Bearer ${jeton}` } })).json()
  const cree = domaines.find((d) => d.nom === domaine)
  await page.request.patch(`${api}/domaines/${cree.id}/statut`, { data: { statut: 'ARCHIVE' }, headers: { Authorization: `Bearer ${jeton}` } })
})

test('affichage mobile du catalogue', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await seConnecter(page, 'GERANT')
  await page.goto('/catalogue/categories/1')
  await expect(page.getByRole('heading', { name: /Savons/ })).toBeVisible()
  await page.screenshot({ path: 'test-results/captures/05-mobile-produits.png', fullPage: true })
  await page.getByRole('button', { name: 'Menu' }).click()
  await expect(page.getByRole('link', { name: 'Catalogue' })).toBeVisible()
  await page.screenshot({ path: 'test-results/captures/06-mobile-menu.png' })
})
