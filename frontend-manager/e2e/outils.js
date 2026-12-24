import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect } from '@playwright/test'

/** Mots de passe des comptes de dev, lus dans le .env racine (jamais commite). */
export const ENV = Object.fromEntries(
  readFileSync(fileURLToPath(new URL('../../.env', import.meta.url)), 'utf8')
    .split(/\r?\n/).filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
)

export const COMPTES = {
  GERANT: ['gerante', ENV.APP_AUTH_SEED_GERANT_PASSWORD],
  MANAGER: ['manager', ENV.APP_AUTH_SEED_MANAGER_PASSWORD],
  VENDEUR: ['vendeur', ENV.APP_AUTH_SEED_VENDEUR_PASSWORD],
  PREPARATION: ['preparation', ENV.APP_AUTH_SEED_PREPARATION_PASSWORD],
  LIVREUR: ['livreur', ENV.APP_AUTH_SEED_LIVREUR_PASSWORD],
}

export async function seConnecter(page, role) {
  const [identifiant, mdp] = COMPTES[role]
  await page.goto('/connexion')
  await page.getByLabel('Identifiant').fill(identifiant)
  await page.getByLabel('Mot de passe').fill(mdp)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('button', { name: 'Déconnexion' })).toBeVisible()
}

/** Petite image PNG valide (1x1) pour le depot de photo. */
export const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4c60000000049454e44ae426082', 'hex')
