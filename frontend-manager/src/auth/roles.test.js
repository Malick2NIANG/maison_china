import { describe, expect, it } from 'vitest'
import { accueilDuRole, pagesDuRole, roleAutorise } from './roles.js'

const ROLES = ['GERANT', 'MANAGER', 'VENDEUR', 'PREPARATION', 'LIVREUR']

describe('menus par role', () => {
  it.each(ROLES)('%s a un menu et une page d\'accueil', (role) => {
    expect(pagesDuRole(role).length).toBeGreaterThan(0)
    expect(accueilDuRole(role)).toBe(pagesDuRole(role)[0].chemin)
  })

  it('seule la Gerante accede au catalogue, sous-pages comprises', () => {
    expect(accueilDuRole('GERANT')).toBe('/catalogue')
    expect(roleAutorise('GERANT', '/catalogue/categories/3')).toBe(true)
    for (const role of ROLES.filter((r) => r !== 'GERANT')) {
      expect(roleAutorise(role, '/catalogue')).toBe(false)
      expect(roleAutorise(role, '/catalogue/domaines/1')).toBe(false)
    }
  })

  it('un role ne voit pas les pages des autres', () => {
    expect(roleAutorise('LIVREUR', '/caisse')).toBe(false)
    expect(roleAutorise('VENDEUR', '/caisse')).toBe(true)
    expect(roleAutorise('PREPARATION', '/personnel')).toBe(false)
  })

  it('pas de faux positif sur un prefixe', () => {
    expect(roleAutorise('GERANT', '/catalogue-pirate')).toBe(false)
  })
})
