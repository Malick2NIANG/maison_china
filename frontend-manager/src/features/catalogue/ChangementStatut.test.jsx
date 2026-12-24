import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ChangementStatut from './ChangementStatut.jsx'

afterEach(() => vi.unstubAllGlobals())

describe('ChangementStatut', () => {
  it('archiver un domaine : compte le contenu et exige la case avant de confirmer', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => ({
      ok: true,
      status: 200,
      json: async () => (url.includes('/categories') ? [{ id: 1 }, { id: 2 }] : { totalElements: 7 }),
    })))
    const onConfirmer = vi.fn().mockResolvedValue()
    render(<ChangementStatut type="domaine" element={{ id: 3, nom: 'Maison', statut: 'ACTIF' }} cible="ARCHIVE" onConfirmer={onConfirmer} onFermer={() => {}} />)

    expect(await screen.findByText(/TOUT son contenu \(2 catégories et 7 produits\)/)).toBeInTheDocument()
    const confirmer = screen.getByRole('button', { name: 'Confirmer' })
    expect(confirmer).toBeDisabled()
    await userEvent.click(screen.getByLabelText(/tout le contenu sera masqué/))
    await userEvent.click(confirmer)
    expect(onConfirmer).toHaveBeenCalledOnce()
  })

  it('affiche le refus du serveur (parent archive)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ totalElements: 0 }) })))
    const erreur = Object.assign(new Error('Restaurez d\'abord son domaine, actuellement archivé.'), { code: 'PARENT_ARCHIVE' })
    render(<ChangementStatut type="categorie" element={{ id: 4, nom: 'Robes', statut: 'ARCHIVE' }} cible="ACTIF" onConfirmer={vi.fn().mockRejectedValue(erreur)} onFermer={() => {}} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Confirmer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Restaurez d\'abord son domaine')
  })
})
