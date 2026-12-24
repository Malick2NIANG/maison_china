import { describe, expect, it } from 'vitest'
import { actionsAffichees, anciennete, lignesParDomaine, messageRefus, nombreArticles, plusAnciennesDabord } from './commandes.js'

describe('commandes (personnel)', () => {
  it("n'affiche que les actions autorisees par le serveur ET prevues a l'ecran", () => {
    expect(actionsAffichees({ actionsPossibles: ['PRETE', 'ANNULEE'] }, ['EN_PREPARATION', 'PRETE'])).toEqual(['PRETE'])
    expect(actionsAffichees({ actionsPossibles: [] }, ['PRETE'])).toEqual([])
    expect(actionsAffichees({}, ['PRETE'])).toEqual([])
  })
  it('file : les plus anciennes d\'abord', () => {
    const c = [{ id: 3, creeLe: '2026-12-24T10:03:00Z' }, { id: 1, creeLe: '2026-12-24T10:01:00Z' }, { id: 2, creeLe: '2026-12-24T10:01:00Z' }]
    expect(plusAnciennesDabord(c).map((x) => x.id)).toEqual([1, 2, 3])
    expect(c[0].id).toBe(3) // tableau d'origine intact
  })
  it('regroupe les articles par domaine dans l\'ordre d\'apparition', () => {
    const lignes = [
      { produitId: 1, domaineId: 2, domaineNom: 'Cosmétique', quantite: 2 },
      { produitId: 9, domaineId: 5, domaineNom: 'Accessoires', quantite: 1 },
      { produitId: 3, domaineId: 2, domaineNom: 'Cosmétique', quantite: 1 },
    ]
    expect(lignesParDomaine(lignes).map((g) => [g.domaineNom, g.lignes.map((l) => l.produitId)])).toEqual([['Cosmétique', [1, 3]], ['Accessoires', [9]]])
    expect(nombreArticles({ lignes })).toBe(4)
  })
  it('anciennete lisible', () => {
    const t = Date.parse('2026-12-24T12:00:00Z')
    expect(anciennete('2026-12-24T11:59:40Z', t)).toBe("à l'instant")
    expect(anciennete('2026-12-24T11:48:00Z', t)).toBe('il y a 12 min')
    expect(anciennete('2026-12-24T09:00:00Z', t)).toBe('il y a 3 h')
  })
  it('message de refus selon le cas', () => {
    expect(messageRefus({ code: 'TRANSITION_INTERDITE' }, 'EN_LIVRAISON')).toMatch(/autre livreur/)
    expect(messageRefus({ code: 'TRANSITION_INTERDITE' }, 'PRETE')).toMatch(/changé entre-temps/)
    expect(messageRefus({ code: 'LIVRAISON_D_UN_AUTRE', message: 'Prise par un autre.' }, 'LIVREE')).toBe('Prise par un autre.')
  })
})
