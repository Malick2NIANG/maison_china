import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './AuthContext.jsx'
import Connexion from './Connexion.jsx'

function monter() {
  return render(
    <MemoryRouter initialEntries={['/connexion']}>
      <AuthProvider>
        <Routes>
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/caisse" element={<p>Page caisse</p>} />
          <Route path="/catalogue" element={<p>Page catalogue</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

const reponse = (status, corps) => ({ ok: status < 400, status, json: async () => corps })
afterEach(() => vi.unstubAllGlobals())

describe('Connexion', () => {
  it('redirige la Gerante vers le catalogue', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reponse(200, { jeton: 'j', identifiant: 'gerante', role: 'GERANT', doitChangerMotDePasse: false })))
    monter()
    await userEvent.type(screen.getByLabelText('Identifiant'), 'gerante')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(await screen.findByText('Page catalogue')).toBeInTheDocument()
  })

  it('identifiants incorrects : message clair', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reponse(401, { code: 'INVALID_CREDENTIALS', message: 'Identifiants incorrects' })))
    monter()
    await userEvent.type(screen.getByLabelText('Identifiant'), 'x')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'y')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Identifiant ou mot de passe incorrect.')
  })

  it('mot de passe temporaire : changement obligatoire avant d\'entrer', async () => {
    const f = vi.fn()
      .mockResolvedValueOnce(reponse(200, { jeton: null, identifiant: 'fatou', role: 'VENDEUR', doitChangerMotDePasse: true }))
      .mockResolvedValueOnce(reponse(200, { jeton: 'j2', identifiant: 'fatou', role: 'VENDEUR', doitChangerMotDePasse: false }))
    vi.stubGlobal('fetch', f)
    monter()
    await userEvent.type(screen.getByLabelText('Identifiant'), 'fatou')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'TempAbc123')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(await screen.findByText('Choisissez votre mot de passe')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Nouveau mot de passe'), 'court')
    await userEvent.type(screen.getByLabelText('Confirmer le mot de passe'), 'court')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer et continuer' }))
    expect(screen.getByRole('alert')).toHaveTextContent('au moins 8 caractères')
    expect(f).toHaveBeenCalledTimes(1)

    await userEvent.clear(screen.getByLabelText('Nouveau mot de passe'))
    await userEvent.clear(screen.getByLabelText('Confirmer le mot de passe'))
    await userEvent.type(screen.getByLabelText('Nouveau mot de passe'), 'MonMotDePasse1')
    await userEvent.type(screen.getByLabelText('Confirmer le mot de passe'), 'MonMotDePasse1')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer et continuer' }))
    expect(await screen.findByText('Page caisse')).toBeInTheDocument()
    expect(JSON.parse(f.mock.calls[1][1].body)).toEqual({ identifiant: 'fatou', motDePasseTemporaire: 'TempAbc123', nouveauMotDePasse: 'MonMotDePasse1' })
  })
})
