import { describe, expect, it } from 'vitest'
import { actualiser, ecrireStockage, LIGNES_MAX, ligneDepuisProduit, lireStockage, QUANTITE_MAX, recapitulatif, reducteur } from './panier.js'

const produit = (id, prix, domaineId = 1, extra = {}) => ({
  id, nom: `P${id}`, prix, photoUrl: null, domaineId, domaineNom: `D${domaineId}`, categorieNom: 'C', disponible: true, ...extra,
})
const ajouter = (lignes, p, q = 1) => reducteur(lignes, { type: 'ajouter', ligne: ligneDepuisProduit(p, q) })

describe('reducteur du panier', () => {
  it('ajoute puis cumule la quantite du meme produit', () => {
    let l = ajouter([], produit(1, 1000), 2)
    l = ajouter(l, produit(1, 1000), 3)
    expect(l).toHaveLength(1)
    expect(l[0].quantite).toBe(5)
  })
  it('plafonne la quantite a QUANTITE_MAX', () => {
    let l = ajouter([], produit(1, 1000), 40)
    l = ajouter(l, produit(1, 1000), 40)
    expect(l[0].quantite).toBe(QUANTITE_MAX)
    l = reducteur(l, { type: 'quantite', produitId: 1, quantite: 999 })
    expect(l[0].quantite).toBe(QUANTITE_MAX)
  })
  it('refuse une ligne au-dela de LIGNES_MAX', () => {
    let l = []
    for (let i = 1; i <= LIGNES_MAX + 3; i++) l = ajouter(l, produit(i, 100))
    expect(l).toHaveLength(LIGNES_MAX)
  })
  it('change la quantite, retire a 0, retire et vide', () => {
    let l = ajouter(ajouter([], produit(1, 1000)), produit(2, 500))
    l = reducteur(l, { type: 'quantite', produitId: 1, quantite: 4 })
    expect(l[0].quantite).toBe(4)
    l = reducteur(l, { type: 'quantite', produitId: 1, quantite: 0 })
    expect(l.map((x) => x.produitId)).toEqual([2])
    l = reducteur(l, { type: 'retirer', produitId: 2 })
    expect(l).toEqual([])
    expect(reducteur(ajouter([], produit(3, 1)), { type: 'vider' })).toEqual([])
  })
})

describe('recapitulatif', () => {
  it('groupe par domaine dans l\'ordre d\'apparition et totalise', () => {
    let l = ajouter([], produit(1, 2500, 2), 2) // D2 : 5000
    l = ajouter(l, produit(2, 1000, 1), 3) // D1 : 3000
    l = ajouter(l, produit(3, 500, 2), 1) // D2 : +500
    const r = recapitulatif(l)
    expect(r.domaines).toEqual([
      { domaineId: 2, domaineNom: 'D2', nombreArticles: 3, sousTotal: 5500 },
      { domaineId: 1, domaineNom: 'D1', nombreArticles: 3, sousTotal: 3000 },
    ])
    expect(r.nombreArticles).toBe(6)
    expect(r.total).toBe(8500)
  })
  it('exclut les lignes indisponibles', () => {
    const l = actualiser(ajouter(ajouter([], produit(1, 1000)), produit(2, 700)), { 1: null })
    expect(recapitulatif(l)).toMatchObject({ total: 700, nombreArticles: 1 })
  })
})

describe('actualiser', () => {
  it('reprend le prix courant, signale rupture et retrait, garde les inconnus', () => {
    const l = [1, 2, 3, 4].reduce((acc, id) => ajouter(acc, produit(id, 1000), 2), [])
    const r = actualiser(l, { 1: produit(1, 1200), 2: produit(2, 1000, 1, { disponible: false }), 3: null })
    expect(r[0]).toMatchObject({ prix: 1200, quantite: 2, indisponible: false })
    expect(r[1].indisponible).toBe(true)
    expect(r[2].indisponible).toBe(true)
    expect(r[3]).toBe(l[3])
  })
  it('une ligne redevenue disponible est de nouveau comptee', () => {
    const l = actualiser(ajouter([], produit(1, 1000)), { 1: null })
    expect(actualiser(l, { 1: produit(1, 1000) })[0].indisponible).toBe(false)
  })
})

describe('stockage', () => {
  it('relit ce qu\'il a ecrit', () => {
    const l = ajouter([], produit(1, 1000), 2)
    expect(lireStockage(ecrireStockage(l))).toEqual(l)
  })
  it.each([null, '', 'pas du json', '[]', '{"version":2,"lignes":[]}', '{"version":1}'])('ignore %s', (brut) => {
    expect(lireStockage(brut)).toEqual([])
  })
  it('ecarte les lignes mal formees', () => {
    const brut = JSON.stringify({ version: 1, lignes: [
      { produitId: 1, quantite: 1, prix: 100 }, { produitId: '2', quantite: 1, prix: 100 },
      { produitId: 3, quantite: 0, prix: 100 }, { produitId: 4, quantite: 1, prix: 1.5 },
    ] })
    expect(lireStockage(brut).map((l) => l.produitId)).toEqual([1])
  })
})
