import { describe, expect, it } from 'vitest'
import { lireFiltres, modifierFiltres, nombreFiltresActifs, TAILLE_PAGE } from './filtres.js'

const p = (s) => new URLSearchParams(s)

describe('filtres du catalogue', () => {
  it('lit les parametres valides', () => {
    expect(lireFiltres(p('q=%20sac%20&domaineId=2&categorieId=5&prixMin=1000&prixMax=5000&disponible=true&tri=prix_asc&page=3'))).toEqual({
      q: 'sac', domaineId: 2, categorieId: 5, prixMin: 1000, prixMax: 5000, disponible: true, tri: 'prix_asc', page: 3, taille: TAILLE_PAGE,
    })
  })
  it('ignore les valeurs invalides', () => {
    expect(lireFiltres(p('domaineId=abc&prixMin=-5&tri=hack&disponible=oui&page=x'))).toEqual({
      q: undefined, domaineId: undefined, categorieId: undefined, prixMin: undefined, prixMax: undefined,
      disponible: undefined, tri: undefined, page: 0, taille: TAILLE_PAGE,
    })
  })
  it('un changement de filtre revient a la premiere page', () => {
    expect(modifierFiltres(p('page=4&q=sac'), { tri: 'recent' }).toString()).toBe('q=sac&tri=recent')
    expect(modifierFiltres(p('page=4'), { page: 5 }).get('page')).toBe('5')
  })
  it('changer de domaine efface la categorie ; une valeur vide supprime le parametre', () => {
    expect(modifierFiltres(p('domaineId=1&categorieId=3'), { domaineId: 2 }).toString()).toBe('domaineId=2')
    expect(modifierFiltres(p('disponible=true&prixMin=100'), { disponible: false, prixMin: undefined }).toString()).toBe('')
  })
  it('compte les filtres actifs (hors recherche et tri)', () => {
    expect(nombreFiltresActifs(lireFiltres(p('q=x&tri=nom&domaineId=1&disponible=true')))).toBe(2)
  })
})
