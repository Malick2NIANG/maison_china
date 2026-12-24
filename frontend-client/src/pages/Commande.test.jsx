import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NotificationProvider } from '../components/Notification.jsx'
import { PanierProvider } from '../panier/PanierContext.jsx'
import { ecrireStockage, ligneDepuisProduit } from '../panier/panier.js'
import Commande from './Commande.jsx'

const savon = { id: 1, nom: 'Savon', prix: 2500, photoUrl: null, domaineId: 1, domaineNom: 'Cosmétique', categorieNom: 'Savons', disponible: true }
const montre = { id: 13, nom: 'Montre', prix: 30000, photoUrl: null, domaineId: 5, domaineNom: 'Accessoires', categorieNom: 'Montres', disponible: true }
const JETON = 'jeton-de-suivi-de-test-0123456789abcdefghij'

function Confirmation() {
  const { state } = useLocation()
  return <p>confirmation {state.commande.id} {state.jeton}</p>
}

let reponsePost
function afficher() {
  return render(
    <MemoryRouter initialEntries={['/commande']}>
      <PanierProvider><NotificationProvider>
        <Routes>
          <Route path="/commande" element={<Commande />} />
          <Route path="/commande/confirmation/:id" element={<Confirmation />} />
        </Routes>
      </NotificationProvider></PanierProvider>
    </MemoryRouter>,
  )
}

async function remplir(user, { livraison = true } = {}) {
  if (livraison) await user.type(screen.getByLabelText('Adresse de livraison'), 'Pikine Icotaf')
  else await user.click(screen.getByLabelText(/Retrait en boutique/))
  await user.type(screen.getByLabelText('Nom complet'), 'Awa Diop')
  await user.type(screen.getByLabelText('Téléphone'), '77 123 45 67')
  await user.click(screen.getByLabelText('Wave'))
}

describe('page Commande', () => {
  beforeEach(() => {
    localStorage.setItem('maisonchine_panier', ecrireStockage([ligneDepuisProduit(savon, 2), ligneDepuisProduit(montre, 1)]))
    reponsePost = () => new Response(JSON.stringify({ commande: { id: 1001, mode: 'LIVRAISON', total: 36500, creeLe: '2026-12-24T10:00:00Z' }, jetonSuivi: JETON }), { status: 201 })
    vi.stubGlobal('fetch', vi.fn(async (url, init) => {
      if (init?.method === 'POST') return reponsePost(JSON.parse(init.body))
      const id = Number(url.split('/').pop())
      return new Response(JSON.stringify(id === 1 ? savon : montre), { status: 200 })
    }))
  })
  afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })

  it('ajoute les frais de livraison au total, gratuit en retrait', async () => {
    const user = userEvent.setup()
    afficher()
    expect(screen.getByTestId('sous-total')).toHaveTextContent('35 000 F CFA')
    expect(screen.getByTestId('frais')).toHaveTextContent('1 500 F CFA')
    expect(screen.getByTestId('total-commande')).toHaveTextContent('36 500 F CFA')
    await user.click(screen.getByLabelText(/Retrait en boutique/))
    expect(screen.getByTestId('frais')).toHaveTextContent('Gratuit')
    expect(screen.getByTestId('total-commande')).toHaveTextContent('35 000 F CFA')
    expect(screen.queryByLabelText('Adresse de livraison')).not.toBeInTheDocument()
  })

  it("bloque l'envoi tant que le formulaire est incomplet", async () => {
    const user = userEvent.setup()
    afficher()
    await user.click(screen.getByRole('button', { name: /^Payer/ }))
    expect(screen.getByText("L'adresse de livraison est obligatoire.")).toBeInTheDocument()
    expect(screen.getByText('Votre nom est obligatoire.')).toBeInTheDocument()
    expect(screen.getByText('Choisissez un moyen de paiement.')).toBeInTheDocument()
    expect(screen.getByLabelText('Adresse de livraison')).toHaveFocus()
    expect(fetch.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('envoie la commande sans prix, vide le panier, memorise le jeton et va a la confirmation', async () => {
    const user = userEvent.setup()
    let corps
    reponsePost = (c) => { corps = c; return new Response(JSON.stringify({ commande: { id: 1001, mode: 'RETRAIT', total: 35000, creeLe: 'x' }, jetonSuivi: JETON }), { status: 201 }) }
    afficher()
    await remplir(user, { livraison: false })
    await user.click(screen.getByRole('button', { name: /^Payer 35\s000 F CFA$/ }))
    expect(await screen.findByText(`confirmation 1001 ${JETON}`)).toBeInTheDocument()
    expect(corps).toEqual({
      mode: 'RETRAIT', moyenPaiement: 'WAVE', client: { nom: 'Awa Diop', telephone: '77 123 45 67' }, adresseLivraison: null, note: null,
      lignes: [{ produitId: 1, quantite: 2 }, { produitId: 13, quantite: 1 }],
    })
    await waitFor(() => expect(JSON.parse(localStorage.getItem('maisonchine_panier')).lignes).toEqual([]))
    expect(JSON.parse(localStorage.getItem('maisonchine_commandes')).commandes[0]).toMatchObject({ id: 1001, jeton: JETON })
  })

  it("affiche l'erreur du serveur sous le bon champ et garde le panier", async () => {
    const user = userEvent.setup()
    reponsePost = () => new Response(JSON.stringify({ code: 'TELEPHONE_INVALIDE', message: 'Numéro refusé par le serveur.', field: 'client.telephone' }), { status: 400 })
    afficher()
    await remplir(user)
    await user.click(screen.getByRole('button', { name: /^Payer/ }))
    expect(await screen.findByText('Numéro refusé par le serveur.')).toBeInTheDocument()
    expect(screen.getByLabelText('Téléphone')).toHaveAttribute('aria-invalid', 'true')
    expect(JSON.parse(localStorage.getItem('maisonchine_panier')).lignes).toHaveLength(2)
    expect(screen.getByRole('button', { name: /^Payer/ })).toBeEnabled()
  })

  it('produit devenu indisponible : le panier est relu et la commande bloquee', async () => {
    const user = userEvent.setup()
    reponsePost = () => {
      montre.disponible = false
      return new Response(JSON.stringify({ code: 'PRODUIT_INDISPONIBLE', message: 'Un produit…', field: 'lignes' }), { status: 409 })
    }
    afficher()
    await remplir(user)
    await user.click(screen.getByRole('button', { name: /^Payer/ }))
    expect(await screen.findByRole('heading', { name: "Un article n'est plus disponible" })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Revenir au panier' })).toBeInTheDocument()
    montre.disponible = true
  })
})
