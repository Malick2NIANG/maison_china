import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../auth/AuthContext.jsx'
import CaissePage from './CaissePage.jsx'

const produit = (id, nom, prix, disponible = true) => ({ id, nom, prix, disponible, domaineNom: 'Cosmétique', photoUrl: null })
const PRODUITS = [produit(101, 'Savon karité', 2500), produit(108, 'Beurre de karité', 4000, false), produit(1020, 'Collier doré', 3000)]
const reponse = (corps, status = 200) => new Response(JSON.stringify(corps), { status })

let serveur
beforeEach(() => {
  localStorage.setItem('maisonchine_manager_jeton', 'jeton-test')
  localStorage.setItem('maisonchine_manager_session', JSON.stringify({ identifiant: 'vendeur', role: 'VENDEUR' }))
  serveur = { envois: [], post: null }
  vi.stubGlobal('fetch', vi.fn(async (url, init = {}) => {
    const u = new URL(url, 'http://x')
    if (u.pathname.endsWith('/auth/me')) return reponse({ identifiant: 'vendeur', role: 'VENDEUR' })
    if (u.pathname.endsWith('/domaines')) return reponse([{ id: 1, nom: 'Cosmétique' }])
    if (u.pathname.endsWith('/produits')) {
      const q = (u.searchParams.get('q') ?? '').toLowerCase()
      const contenu = PRODUITS.filter((p) => p.nom.toLowerCase().includes(q))
      return reponse({ contenu, page: 0, taille: 100, totalElements: contenu.length, totalPages: 1 })
    }
    if (init.method === 'POST' && u.pathname.endsWith('/commandes')) {
      const corps = JSON.parse(init.body)
      serveur.envois.push(corps)
      return serveur.post(corps)
    }
    return reponse({}, 404)
  }))
})
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })

const afficher = () => render(<MemoryRouter><AuthProvider><CaissePage /></AuthProvider></MemoryRouter>)

describe('Caisse du Vendeur', () => {
  it('vend en especes par defaut et affiche le recu du serveur', async () => {
    serveur.post = () => reponse({ jetonSuivi: null, commande: {
      id: 2042, statut: 'RETIREE', moyenPaiement: 'ESPECES', total: 8000, creeLe: '2026-12-24T17:30:00Z',
      lignes: [{ produitId: 101, nom: 'Savon karité', quantite: 2, montant: 5000 }, { produitId: 1020, nom: 'Collier doré', quantite: 1, montant: 3000 }],
    } }, 201)
    const user = userEvent.setup()
    afficher()

    await user.click(await screen.findByRole('button', { name: 'Ajouter Savon karité' }))
    await user.click(screen.getByRole('button', { name: 'Ajouter Savon karité' }))
    await user.click(screen.getByRole('button', { name: 'Ajouter Collier doré' }))
    // Rupture : visible, non ajoutable.
    expect(screen.queryByRole('button', { name: 'Ajouter Beurre de karité' })).not.toBeInTheDocument()
    expect(screen.getByText('Rupture')).toBeInTheDocument()

    const panier = screen.getByRole('region', { name: 'Panier' })
    expect(within(panier).getByRole('radio', { name: 'Espèces' })).toBeChecked()
    await user.click(within(panier).getByRole('button', { name: /^Encaisser 8/ }))

    expect(serveur.envois).toEqual([{ mode: 'RETRAIT', moyenPaiement: 'ESPECES', remiseImmediate: true,
      lignes: [{ produitId: 101, quantite: 2 }, { produitId: 1020, quantite: 1 }] }])
    const recu = await screen.findByRole('region', { name: 'Reçu' })
    expect(within(recu).getByRole('heading', { name: 'Vente n° 2042' })).toBeInTheDocument()
    expect(recu).toHaveTextContent('2 × Savon karité')
    expect(recu).toHaveTextContent('Payé : Espèces')
    expect(recu).toHaveTextContent('Vendeur : vendeur')
    expect(within(recu).getByRole('status')).toHaveTextContent('articles remis au client')

    await user.click(within(recu).getByRole('button', { name: 'Nouvelle vente' }))
    expect(within(await screen.findByRole('region', { name: 'Panier' })).getByText(/Ajoutez des produits/)).toBeInTheDocument()
  })

  it('envoie le moyen choisi et garde le panier si le paiement n\'est pas confirme', async () => {
    serveur.post = () => reponse({ code: 'PAIEMENT_NON_CONFIRME', message: 'Paiement non confirmé', field: 'remiseImmediate' }, 409)
    const user = userEvent.setup()
    afficher()
    await user.click(await screen.findByRole('button', { name: 'Ajouter Collier doré' }))
    const panier = screen.getByRole('region', { name: 'Panier' })
    await user.click(within(panier).getByText('Wave'))
    await user.click(within(panier).getByRole('button', { name: /^Encaisser/ }))

    expect(serveur.envois[0].moyenPaiement).toBe('WAVE')
    expect(await within(panier).findByRole('alert')).toHaveTextContent("la vente n'a pas été enregistrée")
    expect(within(panier).getByText('Collier doré')).toBeInTheDocument()
  })

  it('nomme le produit passe en rupture entre-temps', async () => {
    serveur.post = () => reponse({ code: 'PRODUIT_INDISPONIBLE', message: "Un produit du panier n'est plus disponible (id 101). Retirez-le pour continuer.", field: 'lignes' }, 409)
    const user = userEvent.setup()
    afficher()
    await user.click(await screen.findByRole('button', { name: 'Ajouter Savon karité' }))
    const panier = screen.getByRole('region', { name: 'Panier' })
    await user.click(within(panier).getByRole('button', { name: /^Encaisser/ }))
    expect(await within(panier).findByRole('alert')).toHaveTextContent('« Savon karité » n\'est plus disponible')
  })

  it('ajuste les quantites et filtre par recherche', async () => {
    const user = userEvent.setup()
    afficher()
    await user.click(await screen.findByRole('button', { name: 'Ajouter Savon karité' }))
    const panier = screen.getByRole('region', { name: 'Panier' })
    await user.click(within(panier).getByRole('button', { name: 'Ajouter un Savon karité' }))
    expect(within(panier).getByRole('button', { name: /^Encaisser 5/ })).toBeInTheDocument()
    await user.click(within(panier).getByRole('button', { name: 'Supprimer Savon karité du panier' }))
    expect(within(panier).getByRole('button', { name: /^Encaisser/ })).toBeDisabled()

    await user.type(screen.getByRole('searchbox', { name: 'Rechercher un produit' }), 'collier')
    expect(await screen.findByRole('button', { name: 'Ajouter Collier doré' })).toBeInTheDocument()
    await vi.waitFor(() => expect(screen.queryByRole('button', { name: 'Ajouter Savon karité' })).not.toBeInTheDocument())
  })
})
