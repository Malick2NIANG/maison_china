// Statuts du catalogue et avertissements de cascade, alignes sur la regle du
// backend : un element n'est visible des clients que si lui ET ses parents
// sont ACTIF. Masquer ou archiver un domaine (ou une categorie) masque donc
// tout ce qu'il contient, sans modifier les statuts propres des enfants.

export const LIBELLES_STATUT = { ACTIF: 'Actif', INACTIF: 'Inactif', ARCHIVE: 'Archivé' }

const NOMS = {
  domaine: { le: 'le domaine', un: 'domaine' },
  categorie: { le: 'la catégorie', un: 'catégorie' },
  produit: { le: 'le produit', un: 'produit' },
}

/** Actions proposees selon le statut courant. */
export function actionsStatut(statut) {
  switch (statut) {
    case 'ACTIF':
      return [{ cible: 'INACTIF', libelle: 'Désactiver' }, { cible: 'ARCHIVE', libelle: 'Archiver', danger: true }]
    case 'INACTIF':
      return [{ cible: 'ACTIF', libelle: 'Activer' }, { cible: 'ARCHIVE', libelle: 'Archiver', danger: true }]
    case 'ARCHIVE':
      return [{ cible: 'ACTIF', libelle: 'Restaurer' }]
    default:
      return []
  }
}

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`

/** Ce que contient l'element, en toutes lettres ("3 catégories et 12 produits"). */
export function decrireContenu(type, { categories = 0, produits = 0 } = {}) {
  if (type === 'domaine') return `${pluriel(categories, 'catégorie')} et ${pluriel(produits, 'produit')}`
  if (type === 'categorie') return pluriel(produits, 'produit')
  return ''
}

/**
 * Texte de confirmation d'un changement de statut.
 * @returns {{ titre, message, danger, confirmationRenforcee }}
 *   confirmationRenforcee : archiver un conteneur non vide demande une case a cocher.
 */
export function avertissement(type, nom, depuis, cible, contenu = {}) {
  const n = NOMS[type]
  const conteneur = type !== 'produit'
  const aDuContenu = conteneur && ((contenu.categories ?? 0) + (contenu.produits ?? 0)) > 0
  const detail = conteneur ? decrireContenu(type, contenu) : ''

  if (cible === 'ARCHIVE') {
    return {
      titre: `Archiver ${n.le} « ${nom} » ?`,
      message: conteneur
        ? `Archiver ${n.le} « ${nom} » masque aussi TOUT son contenu (${detail}) : plus rien n'apparaîtra côté clients ni à la caisse. `
          + `${type === 'domaine' ? 'Il' : 'Elle'} disparaît de vos listes (cochez « Afficher les archivés » pour ${type === 'domaine' ? 'le' : 'la'} retrouver) `
          + `et vous ne pourrez plus y ranger de ${type === 'domaine' ? 'catégorie' : 'produit'} avant de ${type === 'domaine' ? 'le' : 'la'} restaurer. `
          + 'Le contenu n\'est pas supprimé et les commandes passées ne changent pas.'
        : `« ${nom} » sera retiré du catalogue et de vos listes (retrouvable avec « Afficher les archivés »). Les commandes passées ne changent pas.`,
      danger: true,
      confirmationRenforcee: aDuContenu,
    }
  }
  if (cible === 'INACTIF') {
    return {
      titre: `Désactiver ${n.le} « ${nom} » ?`,
      message: conteneur
        ? `Tant ${type === 'domaine' ? 'qu\'il' : 'qu\'elle'} est ${type === 'domaine' ? 'inactif' : 'inactive'}, tout son contenu (${detail}) est masqué côté clients et à la caisse. `
          + 'Rien n\'est modifié en dessous : à la réactivation, tout réapparaît exactement comme avant.'
        : `« ${nom} » sera masqué côté clients et à la caisse jusqu'à sa réactivation.`,
      danger: false,
      confirmationRenforcee: false,
    }
  }
  // Vers ACTIF (activation ou restauration)
  return {
    titre: `${depuis === 'ARCHIVE' ? 'Restaurer' : 'Activer'} ${n.le} « ${nom} » ?`,
    message: conteneur
      ? `${type === 'domaine' ? 'Il' : 'Elle'} redevient visible côté clients, avec le contenu qui est lui-même actif (${detail} au total, tous statuts confondus)`
        + `${type === 'categorie' ? ', à condition que son domaine soit actif' : ''}.`
      : `« ${nom} » redevient visible côté clients, à condition que sa catégorie et son domaine soient actifs.`,
    danger: false,
    confirmationRenforcee: false,
  }
}
