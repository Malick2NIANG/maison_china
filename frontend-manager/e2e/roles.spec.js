import { expect, test } from '@playwright/test'
import { seConnecter } from './outils.js'

const ATTENDU = {
  GERANT: { accueil: '/catalogue', menu: ['Catalogue', 'Tableau de bord', 'Commandes', 'Personnel'] },
  MANAGER: { accueil: '/tableau-de-bord', menu: ['Tableau de bord', 'Commandes', 'Personnel'] },
  VENDEUR: { accueil: '/caisse', menu: ['Caisse', 'Retraits en boutique', 'Ruptures de stock'] },
  PREPARATION: { accueil: '/preparation', menu: ['À préparer'] },
  LIVREUR: { accueil: '/livraisons', menu: ['Mes livraisons', 'Historique'] },
}

for (const [role, { accueil, menu }] of Object.entries(ATTENDU)) {
  test(`${role} : connexion, accueil et menu du role`, async ({ page }) => {
    await seConnecter(page, role)
    await expect(page).toHaveURL(accueil)
    const liens = page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link')
    await expect(liens).toHaveCount(menu.length)
    for (const libelle of menu) await expect(liens.filter({ hasText: libelle })).toHaveCount(1)
    if (role !== 'GERANT') {
      await page.goto('/catalogue')
      await expect(page).toHaveURL(accueil) // page hors role -> retour a l'accueil du role
    }
    await page.getByRole('button', { name: 'Déconnexion' }).click()
    await expect(page).toHaveURL('/connexion')
  })
}

test('sans session, toute page renvoie vers la connexion', async ({ page }) => {
  await page.goto('/catalogue/domaines/1')
  await expect(page).toHaveURL('/connexion')
})

test('mauvais mot de passe', async ({ page }) => {
  await page.goto('/connexion')
  await page.getByLabel('Identifiant').fill('gerante')
  await page.getByLabel('Mot de passe').fill('pas-le-bon')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('alert')).toHaveText('Identifiant ou mot de passe incorrect.')
})

test('mot de passe temporaire : changement obligatoire a la 1re connexion', async ({ page, request }) => {
  const api = 'http://localhost:8180/api/v1'
  const { COMPTES } = await import('./outils.js')
  const jeton = (await (await request.post(`${api}/auth/login`, { data: { identifiant: 'manager', motDePasse: COMPTES.MANAGER[1] } })).json()).jeton
  const identifiant = `e2e${Date.now() % 1e8}`
  const cree = await (await request.post(`${api}/personnel`, { data: { identifiant, role: 'LIVREUR' }, headers: { Authorization: `Bearer ${jeton}` } })).json()

  await page.goto('/connexion')
  await page.getByLabel('Identifiant').fill(identifiant)
  await page.getByLabel('Mot de passe').fill(cree.motDePasseTemporaire)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('heading', { name: 'Choisissez votre mot de passe' })).toBeVisible()
  await page.getByLabel('Nouveau mot de passe').fill('Livreur-perso-2026')
  await page.getByLabel('Confirmer le mot de passe').fill('Livreur-perso-2026')
  await page.getByRole('button', { name: 'Enregistrer et continuer' }).click()
  await expect(page).toHaveURL('/livraisons')
})
