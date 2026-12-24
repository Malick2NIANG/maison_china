import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NotificationProvider } from '../../components/Notification.jsx'
import LivraisonsPage from './LivraisonsPage.jsx'
import PreparationPage from './PreparationPage.jsx'

const ligne = (produitId, nom, domaineId, domaineNom, quantite) => ({ produitId, nom, categorieNom: 'Cat', domaineId, domaineNom, prixUnitaire: 1000, quantite, montant: 1000 * quantite })
const commande = (id, statut, extra = {}) => ({
  id, statut, mode: 'LIVRAISON', canal: 'EN_LIGNE', moyenPaiement: 'WAVE', statutPaiement: 'PAYE', clientNom: `Client ${id}`, clientTelephone: '+221771234567',
  adresseLivraison: 'Pikine Icotaf', note: null, lignes: [ligne(1, 'Savon', 1, 'Cosmétique', 2)], total: 3500, actionsPossibles: [],
  creeLe: `2026-12-24T10:0${id % 10}:00Z`, ...extra,
})
const page = (contenu) => ({ contenu, page: 0, taille: 100, totalElements: contenu.length, totalPages: 1 })
const reponse = (corps, status = 200) => new Response(JSON.stringify(corps), { status })

let serveur
beforeEach(() => {
  serveur = { listes: {}, patch: () => reponse({}) }
  vi.stubGlobal('fetch', vi.fn(async (url, init = {}) => {
    if (init.method === 'PATCH') return serveur.patch(url, JSON.parse(init.body))
    const q = new URL(url, 'http://x').searchParams
    return reponse(page(serveur.listes[`${q.get('statut')}|${q.get('mode') ?? ''}|${q.get('mesLivraisons') ?? ''}`] ?? []))
  }))
})
afterEach(() => vi.unstubAllGlobals())

const afficher = (Page) => render(<MemoryRouter><NotificationProvider><Page /></NotificationProvider></MemoryRouter>)

describe('Preparation', () => {
  it('liste les commandes payees (plus anciennes d\'abord) avec articles par domaine et note', async () => {
    serveur.listes['PAYEE||'] = [
      commande(1012, 'PAYEE', { actionsPossibles: ['EN_PREPARATION', 'ANNULEE'] }),
      commande(1011, 'PAYEE', { mode: 'RETRAIT', note: 'Emballage cadeau', actionsPossibles: ['EN_PREPARATION'], lignes: [ligne(1, 'Savon', 1, 'Cosmétique', 2), ligne(13, 'Montre', 5, 'Accessoires', 1)] }),
    ]
    afficher(PreparationPage)
    const file = await screen.findByRole('region', { name: 'À préparer' })
    const cartes = within(file).getAllByRole('article')
    expect(cartes.map((c) => within(c).getByRole('heading', { level: 3 }).textContent)).toEqual(['Commande n° 1011', 'Commande n° 1012'])
    expect(within(cartes[0]).getByText('Emballage cadeau')).toBeInTheDocument()
    expect(within(cartes[0]).getByRole('region', { name: 'Accessoires' })).toHaveTextContent('1 × Montre')
    expect(within(cartes[0]).getByText('Retrait')).toBeInTheDocument()
    // ANNULEE est permis au serveur pour d'autres roles mais pas prevu ici : un seul bouton.
    expect(within(cartes[1]).getAllByRole('button').map((b) => b.textContent)).toEqual(['Commencer la préparation'])
    expect(screen.getByRole('region', { name: 'En préparation' })).toHaveTextContent('Aucune commande en cours de préparation.')
  })

  it('fait avancer une commande, confirme et relit la liste', async () => {
    const user = userEvent.setup()
    serveur.listes['EN_PREPARATION||'] = [commande(1011, 'EN_PREPARATION', { actionsPossibles: ['PRETE'] })]
    let corps
    serveur.patch = (url, c) => { corps = [url, c]; serveur.listes['EN_PREPARATION||'] = []; return reponse({}) }
    afficher(PreparationPage)
    await user.click(await screen.findByRole('button', { name: 'Marquer prête' }))
    expect(corps).toEqual(['/api/v1/commandes/1011/statut', { statut: 'PRETE' }])
    expect(await screen.findByText('Commande n° 1011 prête')).toBeInTheDocument()
    expect(await screen.findByText('Aucune commande en cours de préparation.')).toBeInTheDocument()
  })
})

describe('Livreur', () => {
  it('livraisons en cours (contact complet) et prêtes (sans detail ni telephone)', async () => {
    serveur.listes['EN_LIVRAISON||true'] = [commande(1020, 'EN_LIVRAISON', { actionsPossibles: ['LIVREE'], note: 'Appeler en arrivant' })]
    serveur.listes['PRETE|LIVRAISON|'] = [commande(1021, 'PRETE', { actionsPossibles: ['EN_LIVRAISON'] })]
    afficher(LivraisonsPage)
    const enCours = await screen.findByRole('region', { name: 'En cours' })
    expect(within(enCours).getByRole('link', { name: '+221771234567' })).toHaveAttribute('href', 'tel:+221771234567')
    expect(within(enCours).getByText('Déjà payé')).toBeInTheDocument()
    expect(within(enCours).getByText('Appeler en arrivant')).toBeInTheDocument()
    expect(within(enCours).getByRole('button', { name: 'Marquer livrée' })).toBeInTheDocument()
    const pretes = screen.getByRole('region', { name: 'Prêtes à livrer' })
    expect(within(pretes).getByText(/Pikine Icotaf/)).toBeInTheDocument()
    expect(within(pretes).queryByRole('link')).not.toBeInTheDocument()
    expect(within(pretes).getByRole('button', { name: 'Prendre en charge' })).toBeInTheDocument()
    expect(fetch.mock.calls.map(([u]) => u)).toEqual(expect.arrayContaining([expect.stringContaining('mode=LIVRAISON')]))
  })

  it('commande deja prise par un autre livreur : message clair et liste relue', async () => {
    const user = userEvent.setup()
    serveur.listes['PRETE|LIVRAISON|'] = [commande(1021, 'PRETE', { actionsPossibles: ['EN_LIVRAISON'] })]
    serveur.patch = () => {
      serveur.listes['PRETE|LIVRAISON|'] = []
      return reponse({ code: 'TRANSITION_INTERDITE', message: 'Passage EN_LIVRAISON -> EN_LIVRAISON non autorisé' }, 403)
    }
    afficher(LivraisonsPage)
    await user.click(await screen.findByRole('button', { name: 'Prendre en charge' }))
    expect(await screen.findByText(/vient d’être prise en charge par un autre livreur/)).toBeInTheDocument()
    expect(await screen.findByText("Aucune commande prête à livrer pour l'instant.")).toBeInTheDocument()
  })
})
