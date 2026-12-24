import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { memoriserCommande } from '../commandes/commandes.js'
import Suivi from './Suivi.jsx'

const JETON = 'jeton-de-suivi-de-test-0123456789abcdefghij'
const commande = {
  id: 1001, canal: 'EN_LIGNE', mode: 'LIVRAISON', statut: 'EN_PREPARATION', moyenPaiement: 'WAVE', statutPaiement: 'PAYE',
  lignes: [{ produitId: 1, nom: 'Savon', domaineNom: 'Cosmétique', quantite: 2, montant: 5000 }],
  domaines: [{ domaineId: 1, domaineNom: 'Cosmétique', nombreArticles: 2, sousTotal: 5000 }],
  sousTotal: 5000, fraisLivraison: 1500, total: 6500,
  etapes: [{ statut: 'CREEE', horodatage: '2026-12-24T10:00:00Z' }, { statut: 'PAYEE', horodatage: '2026-12-24T10:00:01Z' }, { statut: 'EN_PREPARATION', horodatage: '2026-12-24T10:05:00Z' }],
  creeLe: '2026-12-24T10:00:00Z',
}
const afficher = (url) => render(<MemoryRouter initialEntries={[url]}><Routes><Route path="/suivi/:id" element={<Suivi />} /></Routes></MemoryRouter>)

describe('page Suivi', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async (url, init) => (init.headers['X-Jeton-Suivi'] === JETON
      ? new Response(JSON.stringify(commande), { status: 200 })
      : new Response(JSON.stringify({ code: 'NOT_FOUND', message: 'Commande introuvable' }), { status: 404 }))))
  })
  afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })

  it('lit le statut avec le jeton memorise et l\'envoie en en-tete', async () => {
    localStorage.setItem('maisonchine_commandes', memoriserCommande(null, { id: 1001, jeton: JETON }))
    afficher('/suivi/1001')
    expect(await screen.findByTestId('statut-suivi')).toHaveTextContent('En préparation')
    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('En préparation')
    expect(fetch).toHaveBeenCalledWith('/api/v1/commandes/1001/suivi', expect.objectContaining({ headers: { 'X-Jeton-Suivi': JETON } }))
  })

  it('jeton dans le lien (#) : memorise sur cet appareil', async () => {
    afficher(`/suivi/1001#${JETON}`)
    expect(await screen.findByTestId('statut-suivi')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('maisonchine_commandes')).commandes[0]).toMatchObject({ id: 1001, jeton: JETON })
  })

  it('sans jeton : formulaire ; mauvais code : introuvable', async () => {
    const user = userEvent.setup()
    afficher('/suivi/1001')
    await user.type(screen.getByLabelText('Code de suivi'), 'mauvais-code-mais-bien-forme-12345')
    await user.click(screen.getByRole('button', { name: 'Suivre' }))
    expect(await screen.findByRole('heading', { name: 'Commande introuvable' })).toBeInTheDocument()
  })

  it('actualise a la demande', async () => {
    const user = userEvent.setup()
    localStorage.setItem('maisonchine_commandes', memoriserCommande(null, { id: 1001, jeton: JETON }))
    afficher('/suivi/1001')
    await screen.findByTestId('statut-suivi')
    commande.statut = 'PRETE'
    await user.click(screen.getByRole('button', { name: 'Actualiser le statut' }))
    expect(await screen.findByText('Prête, bientôt en route', { selector: '[data-testid="statut-suivi"]' })).toBeInTheDocument()
    commande.statut = 'EN_PREPARATION'
  })
})
