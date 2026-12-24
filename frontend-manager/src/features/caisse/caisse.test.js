import { describe, expect, it } from 'vitest'
import { ajouter, changerQuantite, corpsVente, messageEncaissement, nombreArticles, retirer, totalPanier } from './caisse.js'

const savon = { id: 101, nom: 'Savon karité', prix: 2500, photoUrl: null }
const collier = { id: 1020, nom: 'Collier fantaisie doré', prix: 3000, photoUrl: '/api/v1/photos/x.jpg' }

describe('panier de la caisse', () => {
  it('ajoute, cumule et calcule le total', () => {
    let p = ajouter([], savon)
    p = ajouter(p, collier)
    p = ajouter(p, savon)
    expect(p.map((l) => [l.produitId, l.quantite])).toEqual([[101, 2], [1020, 1]])
    expect(totalPanier(p)).toBe(8000)
    expect(nombreArticles(p)).toBe(3)
  })

  it('borne la quantite a 50 et retire la ligne a 0', () => {
    let p = ajouter([], savon)
    p = changerQuantite(p, 101, 80)
    expect(p[0].quantite).toBe(50)
    expect(changerQuantite(p, 101, 0)).toEqual([])
    expect(retirer(ajouter(p, collier), 101).map((l) => l.produitId)).toEqual([1020])
  })

  it('envoie un retrait avec remise immediate, sans prix', () => {
    const p = ajouter(ajouter([], savon), collier)
    expect(corpsVente(p, 'ESPECES')).toEqual({
      mode: 'RETRAIT', moyenPaiement: 'ESPECES', remiseImmediate: true,
      lignes: [{ produitId: 101, quantite: 1 }, { produitId: 1020, quantite: 1 }],
    })
  })

  it('nomme le produit devenu indisponible', () => {
    const p = ajouter([], savon)
    const e = { code: 'PRODUIT_INDISPONIBLE', message: "Un produit du panier n'est plus disponible (id 101). Retirez-le pour continuer." }
    expect(messageEncaissement(e, p)).toMatch(/« Savon karité » n'est plus disponible/)
    expect(messageEncaissement({ code: 'PAIEMENT_NON_CONFIRME', message: 'x' }, p)).toMatch(/n'a pas été enregistrée/)
    expect(messageEncaissement({ code: 'AUTRE', message: 'Erreur du serveur (500)' }, p)).toBe('Erreur du serveur (500)')
  })
})
