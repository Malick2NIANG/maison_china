import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NotificationProvider } from '../components/Notification.jsx'
import { PanierProvider } from '../panier/PanierContext.jsx'
import { ecrireStockage, ligneDepuisProduit } from '../panier/panier.js'
import Panier from './Panier.jsx'

const produits = {
  1: { id: 1, nom: 'Sac cabas', prix: 15000, photoUrl: null, domaineId: 1, domaineNom: 'Accessoires', categorieNom: 'Sacs', disponible: true },
  2: { id: 2, nom: 'Crème', prix: 4000, photoUrl: null, domaineId: 2, domaineNom: 'Cosmétique', categorieNom: 'Soins', disponible: true },
  3: { id: 3, nom: 'Lampe', prix: 9000, photoUrl: null, domaineId: 3, domaineNom: 'Maison', categorieNom: 'Déco', disponible: true },
}

function afficher() {
  return render(
    <MemoryRouter><PanierProvider><NotificationProvider><Panier /></NotificationProvider></PanierProvider></MemoryRouter>,
  )
}

describe('page Panier', () => {
  beforeEach(() => {
    localStorage.setItem('maisonchine_panier', ecrireStockage([
      ligneDepuisProduit(produits[1], 2), ligneDepuisProduit(produits[2], 1), ligneDepuisProduit(produits[3], 1),
    ]))
    // Le serveur : le sac a augmente, la lampe a ete retiree du catalogue.
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      const id = Number(url.split('/').pop())
      if (id === 3) return new Response(JSON.stringify({ code: 'NOT_FOUND', message: 'introuvable' }), { status: 404 })
      return new Response(JSON.stringify(id === 1 ? { ...produits[1], prix: 16000 } : produits[id]), { status: 200 })
    }))
  })
  afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })

  it('actualise les prix, ecarte le produit retire et totalise par domaine', async () => {
    afficher()
    await waitFor(() => expect(screen.getByTestId('total-panier')).toHaveTextContent('36 000 F CFA'))
    expect(screen.getByText(/n'est plus disponible/)).toBeInTheDocument()
    const recap = screen.getByTestId('recap-domaines')
    expect(recap).toHaveTextContent('Accessoires')
    expect(recap).toHaveTextContent('Cosmétique')
    expect(recap).not.toHaveTextContent('Maison')
  })

  it('modifie la quantite et retire une ligne', async () => {
    const user = userEvent.setup()
    afficher()
    await waitFor(() => expect(screen.getByTestId('total-panier')).toHaveTextContent('36 000'))
    await user.click(screen.getAllByRole('button', { name: 'Augmenter la quantité' })[1])
    expect(screen.getByTestId('total-panier')).toHaveTextContent('40 000 F CFA')
    await user.click(screen.getByRole('button', { name: 'Retirer Sac cabas du panier' }))
    expect(screen.getByTestId('total-panier')).toHaveTextContent('8 000 F CFA')
    expect(JSON.parse(localStorage.getItem('maisonchine_panier')).lignes).toHaveLength(2)
  })

  it('Commander est bloque tant qu\'un article est indisponible', async () => {
    afficher()
    expect(await screen.findByRole('button', { name: 'Commander' })).toBeDisabled()
    expect(screen.getByText('Retirez les articles indisponibles pour commander.')).toBeInTheDocument()
  })
})
