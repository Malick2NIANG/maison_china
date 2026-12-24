import { expect, test } from '@playwright/test'
import { COMPTES, seConnecter } from './outils.js'

// Contre le VRAI backend : la commande est passee comme un client (API publique),
// puis traitee dans les ecrans Preparation et Livreur. La base de dev contient
// d'autres commandes : on cible toujours la notre par son numero.
const API = 'http://localhost:8180/api/v1'

async function passerCommande(request, mode, note) {
  const r = await request.post(`${API}/commandes`, { data: {
    mode, moyenPaiement: 'WAVE', client: { nom: 'Client e2e Manager', telephone: '77 765 43 21' },
    adresseLivraison: mode === 'LIVRAISON' ? 'Pikine Icotaf, villa 12' : null, note,
    lignes: [{ produitId: 101, quantite: 2 }, { produitId: 115, quantite: 1 }], // catalogue de lancement : savon, parfum
  } })
  expect(r.status()).toBe(201)
  const { commande, jetonSuivi } = await r.json()
  return { id: commande.id, jeton: jetonSuivi }
}

const statutClient = async (request, { id, jeton }) =>
  (await (await request.get(`${API}/commandes/${id}/suivi`, { headers: { 'X-Jeton-Suivi': jeton } })).json()).statut

async function jetonPersonnel(request, role) {
  const [identifiant, motDePasse] = COMPTES[role]
  return (await (await request.post(`${API}/auth/login`, { data: { identifiant, motDePasse } })).json()).jeton
}

test('une commande traverse Preparation puis Livreur jusqu\'a « Livrée »', async ({ page, request }) => {
  const note = `Sonner deux fois (e2e ${Date.now()})`
  const cmd = await passerCommande(request, 'LIVRAISON', note)
  expect(await statutClient(request, cmd)).toBe('PAYEE')

  // --- Preparation
  await seConnecter(page, 'PREPARATION')
  await expect(page).toHaveURL('/preparation')
  const aPreparer = page.getByRole('region', { name: 'À préparer' })
  const enPreparation = page.getByRole('region', { name: 'En préparation' })
  let carte = aPreparer.getByTestId(`commande-${cmd.id}`)
  await expect(carte).toBeVisible()
  await expect(carte).toContainText(note)
  await expect(carte.getByRole('region', { name: 'Cosmétique' })).toContainText('2 × Savon karité & vitamine E')
  await expect(carte.getByRole('region', { name: 'Cosmétique' })).toContainText('1 × Eau de parfum signature')
  await expect(carte.getByText('Livraison', { exact: true })).toBeVisible()
  await carte.getByRole('button', { name: 'Commencer la préparation' }).click()
  await expect(page.getByText(`Commande n° ${cmd.id} en préparation`)).toBeVisible()
  carte = enPreparation.getByTestId(`commande-${cmd.id}`)
  await expect(carte).toBeVisible()
  await expect(aPreparer.getByTestId(`commande-${cmd.id}`)).toHaveCount(0)
  expect(await statutClient(request, cmd)).toBe('EN_PREPARATION')
  await carte.getByRole('button', { name: 'Marquer prête' }).click()
  await expect(page.getByText(`Commande n° ${cmd.id} prête`)).toBeVisible()
  await expect(page.getByTestId(`commande-${cmd.id}`)).toHaveCount(0)
  expect(await statutClient(request, cmd)).toBe('PRETE')
  await page.getByRole('button', { name: 'Déconnexion' }).click()

  // --- Livreur
  await seConnecter(page, 'LIVREUR')
  await expect(page).toHaveURL('/livraisons')
  const pretes = page.getByRole('region', { name: 'Prêtes à livrer' })
  const enCours = page.getByRole('region', { name: 'En cours' })
  carte = pretes.getByTestId(`commande-${cmd.id}`)
  await expect(carte).toContainText('Pikine Icotaf, villa 12')
  await expect(carte.getByRole('link')).toHaveCount(0) // pas de telephone avant la prise en charge
  await carte.getByRole('button', { name: 'Prendre en charge' }).click()
  await expect(page.getByText(`Commande n° ${cmd.id} prise en charge`)).toBeVisible()
  carte = enCours.getByTestId(`commande-${cmd.id}`)
  await expect(carte.getByRole('link', { name: '+221777654321' })).toHaveAttribute('href', 'tel:+221777654321')
  await expect(carte).toContainText('Déjà payé')
  await expect(carte).toContainText(note)
  expect(await statutClient(request, cmd)).toBe('EN_LIVRAISON')
  await carte.getByRole('button', { name: 'Marquer livrée' }).click()
  await expect(page.getByText(`Commande n° ${cmd.id} livrée`)).toBeVisible()
  await expect(page.getByTestId(`commande-${cmd.id}`)).toHaveCount(0)
  expect(await statutClient(request, cmd)).toBe('LIVREE')
})

test('un retrait en boutique pret n\'apparait pas chez le livreur', async ({ page, request }) => {
  const cmd = await passerCommande(request, 'RETRAIT', null)
  const jeton = await jetonPersonnel(request, 'PREPARATION')
  for (const statut of ['EN_PREPARATION', 'PRETE']) {
    const r = await request.patch(`${API}/commandes/${cmd.id}/statut`, { headers: { Authorization: `Bearer ${jeton}` }, data: { statut } })
    expect(r.ok()).toBeTruthy()
  }
  await seConnecter(page, 'LIVREUR')
  await expect(page.getByRole('region', { name: 'Prêtes à livrer' })).toBeVisible()
  await expect(page.getByTestId(`commande-${cmd.id}`)).toHaveCount(0)
})

test('« Actualiser » fait apparaitre une nouvelle commande sans recharger la page', async ({ page, request }) => {
  await seConnecter(page, 'PREPARATION')
  await expect(page.getByRole('region', { name: 'À préparer' })).toBeVisible()
  const cmd = await passerCommande(request, 'RETRAIT', null)
  await expect(page.getByTestId(`commande-${cmd.id}`)).toHaveCount(0)
  await page.getByRole('button', { name: 'Actualiser' }).click()
  await expect(page.getByRole('region', { name: 'À préparer' }).getByTestId(`commande-${cmd.id}`)).toBeVisible()
})

for (const [role, url] of [['PREPARATION', '/preparation'], ['LIVREUR', '/livraisons']]) {
  test(`${role} : rendu mobile 360 px et bureau`, async ({ page, request }) => {
    const cmd = await passerCommande(request, 'LIVRAISON', 'Merci de bien emballer le parfum')
    if (role === 'LIVREUR') {
      const jp = await jetonPersonnel(request, 'PREPARATION')
      for (const statut of ['EN_PREPARATION', 'PRETE']) {
        await request.patch(`${API}/commandes/${cmd.id}/statut`, { headers: { Authorization: `Bearer ${jp}` }, data: { statut } })
      }
      const jl = await jetonPersonnel(request, 'LIVREUR')
      await request.patch(`${API}/commandes/${cmd.id}/statut`, { headers: { Authorization: `Bearer ${jl}` }, data: { statut: 'EN_LIVRAISON' } })
    }
    await page.setViewportSize({ width: 360, height: 780 })
    await seConnecter(page, role)
    await expect(page).toHaveURL(url)
    await expect(page.getByTestId(`commande-${cmd.id}`)).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    await page.screenshot({ path: `e2e/captures/mobile-${role.toLowerCase()}.png` })
    await page.setViewportSize({ width: 1366, height: 860 })
    await page.screenshot({ path: `e2e/captures/bureau-${role.toLowerCase()}.png` })
    if (role === 'LIVREUR') { // on termine la course pour ne pas laisser de livraison ouverte
      await page.getByTestId(`commande-${cmd.id}`).getByRole('button', { name: 'Marquer livrée' }).click()
      await expect(page.getByTestId(`commande-${cmd.id}`)).toHaveCount(0)
    }
  })
}
