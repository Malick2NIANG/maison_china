import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiGet, enregistrerJeton, lireJeton, SESSION_EXPIREE, urlPhoto } from './client.js'

const repondre = (status, corps) => vi.fn().mockResolvedValue({
  ok: status < 400, status, json: async () => corps,
})

afterEach(() => vi.unstubAllGlobals())

describe('client API', () => {
  it('joint le jeton et remonte le format d\'erreur standard', async () => {
    enregistrerJeton('abc')
    const f = repondre(409, { code: 'NOM_DEJA_UTILISE', message: 'Déjà pris', field: 'nom' })
    vi.stubGlobal('fetch', f)
    await expect(apiGet('/domaines')).rejects.toMatchObject({ code: 'NOM_DEJA_UTILISE', field: 'nom', status: 409, message: 'Déjà pris' })
    expect(f.mock.calls[0][1].headers.Authorization).toBe('Bearer abc')
  })

  it('401 avec jeton : efface la session et previent l\'application', async () => {
    enregistrerJeton('abc')
    vi.stubGlobal('fetch', repondre(401, { code: 'UNAUTHENTICATED', message: 'x' }))
    const ecoute = vi.fn()
    window.addEventListener(SESSION_EXPIREE, ecoute)
    await expect(apiGet('/auth/me')).rejects.toMatchObject({ code: 'UNAUTHENTICATED' })
    expect(lireJeton()).toBeNull()
    expect(ecoute).toHaveBeenCalledOnce()
    window.removeEventListener(SESSION_EXPIREE, ecoute)
  })

  it('403 ne deconnecte pas (role insuffisant, session valide)', async () => {
    enregistrerJeton('abc')
    vi.stubGlobal('fetch', repondre(403, { code: 'ACCESS_DENIED', message: 'x' }))
    await expect(apiGet('/personnel')).rejects.toMatchObject({ code: 'ACCESS_DENIED' })
    expect(lireJeton()).toBe('abc')
  })

  it('reseau coupe : message lisible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(apiGet('/catalogue')).rejects.toMatchObject({ code: 'RESEAU' })
  })

  it('URL de photo relative a l\'API ou absolue', () => {
    expect(urlPhoto('/api/v1/photos/a.jpg')).toBe('/api/v1/photos/a.jpg')
    expect(urlPhoto('https://cdn.exemple.sn/a.jpg')).toBe('https://cdn.exemple.sn/a.jpg')
    expect(urlPhoto(null)).toBeNull()
  })
})
