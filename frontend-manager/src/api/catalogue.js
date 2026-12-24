// Appels du catalogue (Domaine > Categorie > Produit). La Gerante voit les
// elements INACTIF, et ARCHIVE avec inclureArchives=true.
import { apiEnvoyerFichier, apiGet, apiPatch, apiPost, apiPut } from './client.js'

const qs = (params) => {
  const p = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') p.set(k, v)
  })
  const s = p.toString()
  return s ? `?${s}` : ''
}

export const catalogueApi = {
  domaines: (inclureArchives) => apiGet(`/domaines${qs({ inclureArchives })}`),
  domaine: (id) => apiGet(`/domaines/${id}`),
  creerDomaine: (saisie) => apiPost('/domaines', saisie),
  modifierDomaine: (id, saisie) => apiPut(`/domaines/${id}`, saisie),
  statutDomaine: (id, statut) => apiPatch(`/domaines/${id}/statut`, { statut }),

  categories: (domaineId, inclureArchives) => apiGet(`/categories${qs({ domaineId, inclureArchives })}`),
  categorie: (id) => apiGet(`/categories/${id}`),
  creerCategorie: (saisie) => apiPost('/categories', saisie),
  modifierCategorie: (id, saisie) => apiPut(`/categories/${id}`, saisie),
  statutCategorie: (id, statut) => apiPatch(`/categories/${id}/statut`, { statut }),

  produits: (filtre) => apiGet(`/produits${qs(filtre)}`),
  creerProduit: (saisie) => apiPost('/produits', saisie),
  modifierProduit: (id, saisie) => apiPut(`/produits/${id}`, saisie),
  statutProduit: (id, statut) => apiPatch(`/produits/${id}/statut`, { statut }),
  disponibilite: (id, disponible) => apiPatch(`/produits/${id}/disponibilite`, { disponible }),
  deposerPhoto: (fichier) => apiEnvoyerFichier('/photos', 'fichier', fichier),

  /** Nombre de produits (tous statuts) sous un domaine ou une categorie, pour les avertissements. */
  compterProduits: async (filtre) => (await apiGet(`/produits${qs({ ...filtre, inclureArchives: true, taille: 1 })}`)).totalElements,
}
