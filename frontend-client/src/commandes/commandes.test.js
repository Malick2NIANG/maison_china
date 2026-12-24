import { describe, expect, it } from 'vitest'
import {
  construireSaisie, etapesSuivi, FORMULAIRE_VIDE, fraisPour, jetonDuFragment, libelleStatut, lienSuivi, lireCommandes,
  memoriserCommande, telephoneValide, validerFormulaire,
} from './commandes.js'

const complet = { ...FORMULAIRE_VIDE, adresse: 'Pikine Icotaf', nom: 'Awa Diop', telephone: '77 123 45 67', moyenPaiement: 'WAVE' }

describe('telephone (meme regle que le backend)', () => {
  it.each(['771234567', '77 123 45 67', '+221 77 123 45 67', '00221771234567', '221781234567', '33 821 00 00', '76-123-45-67'])('accepte %s', (t) => {
    expect(telephoneValide(t)).toBe(true)
  })
  it.each(['', '12345', '721234567', '7712345678', '+33612345678', 'abc'])('refuse %s', (t) => {
    expect(telephoneValide(t)).toBe(false)
  })
})

describe('validation du formulaire', () => {
  it('formulaire complet : aucune erreur', () => {
    expect(validerFormulaire(complet)).toEqual({})
  })
  it('champs obligatoires', () => {
    expect(Object.keys(validerFormulaire(FORMULAIRE_VIDE)).sort()).toEqual(['adresse', 'moyenPaiement', 'nom', 'telephone'])
  })
  it("l'adresse n'est exigee qu'en livraison", () => {
    expect(validerFormulaire({ ...complet, mode: 'RETRAIT', adresse: '' })).toEqual({})
  })
  it('refuse les especes (comptoir uniquement) et les textes trop longs', () => {
    const e = validerFormulaire({ ...complet, moyenPaiement: 'ESPECES', nom: 'x'.repeat(121), note: 'x'.repeat(301) })
    expect(Object.keys(e).sort()).toEqual(['moyenPaiement', 'nom', 'note'])
  })
})

describe('corps de POST /commandes', () => {
  const lignes = [
    { produitId: 1, quantite: 2, prix: 2500, indisponible: false },
    { produitId: 4, quantite: 1, prix: 9000, indisponible: true },
  ]
  it('sans prix, sans lignes indisponibles, champs nettoyes', () => {
    expect(construireSaisie({ ...complet, adresse: '  Pikine  ', note: '   ' }, lignes)).toEqual({
      mode: 'LIVRAISON', moyenPaiement: 'WAVE', client: { nom: 'Awa Diop', telephone: '77 123 45 67' },
      adresseLivraison: 'Pikine', note: null, lignes: [{ produitId: 1, quantite: 2 }],
    })
  })
  it("en retrait, l'adresse saisie avant de changer de mode n'est pas envoyee", () => {
    expect(construireSaisie({ ...complet, mode: 'RETRAIT' }, lignes).adresseLivraison).toBeNull()
  })
  it('frais : 1 500 en livraison, gratuit en retrait', () => {
    expect(fraisPour('LIVRAISON')).toBe(1500)
    expect(fraisPour('RETRAIT')).toBe(0)
  })
})

describe('suivi', () => {
  it('frise de livraison : etapes faites, courante, a venir, avec horodatage', () => {
    const e = etapesSuivi('LIVRAISON', 'EN_PREPARATION', [{ statut: 'CREEE', horodatage: 't0' }, { statut: 'PAYEE', horodatage: 't1' }])
    expect(e.map((x) => x.statut)).toEqual(['CREEE', 'PAYEE', 'EN_PREPARATION', 'PRETE', 'EN_LIVRAISON', 'LIVREE'])
    expect(e.map((x) => x.etat)).toEqual(['fait', 'fait', 'courant', 'a-venir', 'a-venir', 'a-venir'])
    expect(e[1].horodatage).toBe('t1')
  })
  it('frise de retrait sans etape de livraison', () => {
    expect(etapesSuivi('RETRAIT', 'RETIREE').map((x) => x.statut)).toEqual(['CREEE', 'PAYEE', 'EN_PREPARATION', 'PRETE', 'RETIREE'])
  })
  it('libelle de PRETE selon le mode', () => {
    expect(libelleStatut('PRETE', 'RETRAIT')).toMatch(/retirer/)
    expect(libelleStatut('PRETE', 'LIVRAISON')).toMatch(/en route/)
  })
  it('lien de suivi : jeton dans le fragment, relu tel quel', () => {
    const jeton = 'AbC-123_xyzAbC-123_xyzAbC-123_xyzAbC-123_x'
    const lien = lienSuivi('https://exemple.sn', 1001, jeton)
    expect(lien).toBe(`https://exemple.sn/suivi/1001#${jeton}`)
    expect(jetonDuFragment(new URL(lien).hash)).toBe(jeton)
    expect(jetonDuFragment('#<script>')).toBeNull()
    expect(jetonDuFragment('')).toBeNull()
  })
  it('commandes memorisees : derniere en tete, sans doublon, donnees corrompues ignorees', () => {
    let brut = memoriserCommande(null, { id: 1001, jeton: 'a' })
    brut = memoriserCommande(brut, { id: 1002, jeton: 'b' })
    brut = memoriserCommande(brut, { id: 1001, jeton: 'a' })
    expect(lireCommandes(brut).map((c) => c.id)).toEqual([1001, 1002])
    expect(lireCommandes('nimporte')).toEqual([])
    expect(lireCommandes('{"version":1,"commandes":[{"id":"x","jeton":"a"}]}')).toEqual([])
  })
})
