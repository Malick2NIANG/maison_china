import { describe, expect, it } from 'vitest'
import { actionsStatut, avertissement, decrireContenu } from './statuts.js'

describe('actions de statut', () => {
  it('propose desactiver/archiver, activer/archiver, restaurer', () => {
    expect(actionsStatut('ACTIF').map((a) => a.cible)).toEqual(['INACTIF', 'ARCHIVE'])
    expect(actionsStatut('INACTIF').map((a) => a.cible)).toEqual(['ACTIF', 'ARCHIVE'])
    expect(actionsStatut('ARCHIVE').map((a) => a.cible)).toEqual(['ACTIF'])
  })
})

describe('avertissements de cascade', () => {
  it('archiver un domaine annonce tout ce qui sera masque et exige une confirmation', () => {
    const a = avertissement('domaine', 'Électronique', 'ACTIF', 'ARCHIVE', { categories: 3, produits: 12 })
    expect(a.danger).toBe(true)
    expect(a.confirmationRenforcee).toBe(true)
    expect(a.message).toContain('TOUT son contenu (3 catégories et 12 produits)')
    expect(a.message).toContain('commandes passées ne changent pas')
  })

  it('un domaine vide s\'archive sans case a cocher', () => {
    expect(avertissement('domaine', 'Test', 'ACTIF', 'ARCHIVE', { categories: 0, produits: 0 }).confirmationRenforcee).toBe(false)
  })

  it('desactiver une categorie : accord au feminin, rien n\'est modifie en dessous', () => {
    const a = avertissement('categorie', 'Robes', 'ACTIF', 'INACTIF', { produits: 1 })
    expect(a.message).toContain('qu\'elle est inactive')
    expect(a.message).toContain('1 produit)')
    expect(a.message).toContain('réapparaît exactement comme avant')
    expect(a.danger).toBe(false)
  })

  it('restaurer un produit rappelle la condition sur les parents', () => {
    const a = avertissement('produit', 'Savon', 'ARCHIVE', 'ACTIF')
    expect(a.titre).toBe('Restaurer le produit « Savon » ?')
    expect(a.message).toContain('sa catégorie et son domaine soient actifs')
  })

  it('pluriels', () => {
    expect(decrireContenu('domaine', { categories: 1, produits: 2 })).toBe('1 catégorie et 2 produits')
  })
})
