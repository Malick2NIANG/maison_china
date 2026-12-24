// Filtres du catalogue <-> parametres d'URL (partageables, bouton retour du navigateur).
export const TAILLE_PAGE = 24
export const TRIS = [
  { valeur: '', libelle: 'Pertinence' },
  { valeur: 'prix_asc', libelle: 'Prix croissant' },
  { valeur: 'prix_desc', libelle: 'Prix décroissant' },
  { valeur: 'recent', libelle: 'Nouveautés' },
  { valeur: 'nom', libelle: 'Nom (A → Z)' },
]

const entier = (v) => (/^\d+$/.test(v ?? '') ? Number(v) : undefined)

/** URLSearchParams -> filtre pour GET /produits (valeurs invalides ignorees). */
export function lireFiltres(params) {
  const tri = params.get('tri') ?? ''
  return {
    q: params.get('q')?.trim() || undefined,
    domaineId: entier(params.get('domaineId')),
    categorieId: entier(params.get('categorieId')),
    prixMin: entier(params.get('prixMin')),
    prixMax: entier(params.get('prixMax')),
    disponible: params.get('disponible') === 'true' ? true : undefined,
    tri: TRIS.some((t) => t.valeur === tri) ? tri || undefined : undefined,
    page: entier(params.get('page')) ?? 0,
    taille: TAILLE_PAGE,
  }
}

/** Applique un changement ; tout changement de filtre revient a la page 1. */
export function modifierFiltres(params, changements) {
  const p = new URLSearchParams(params)
  Object.entries(changements).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '' || v === false) p.delete(k)
    else p.set(k, String(v))
  })
  if (!('page' in changements)) p.delete('page')
  if ('domaineId' in changements && !('categorieId' in changements)) p.delete('categorieId')
  return p
}

export const nombreFiltresActifs = (f) =>
  [f.domaineId, f.categorieId, f.prixMin, f.prixMax, f.disponible].filter((v) => v !== undefined).length
