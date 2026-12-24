// Menus par role. Seules les pages de la Gerante ont un vrai contenu pour
// l'instant ; les autres sont des pages "a venir" (coquille qui ne casse rien).

export const LIBELLES_ROLES = {
  GERANT: 'Gérante',
  MANAGER: 'Manager',
  VENDEUR: 'Vendeur',
  PREPARATION: 'Préparation',
  LIVREUR: 'Livreur',
}

/** Entrees de menu : chemin, libelle, roles autorises, aVenir = pas encore construite. */
export const PAGES = [
  { chemin: '/catalogue', libelle: 'Catalogue', roles: ['GERANT'] },
  { chemin: '/tableau-de-bord', libelle: 'Tableau de bord', roles: ['MANAGER', 'GERANT'], aVenir: true },
  { chemin: '/commandes', libelle: 'Commandes', roles: ['MANAGER', 'GERANT'], aVenir: true },
  { chemin: '/personnel', libelle: 'Personnel', roles: ['MANAGER', 'GERANT'], aVenir: true },
  { chemin: '/caisse', libelle: 'Caisse', roles: ['VENDEUR'], aVenir: true },
  { chemin: '/retraits', libelle: 'Retraits en boutique', roles: ['VENDEUR'], aVenir: true },
  { chemin: '/disponibilites', libelle: 'Ruptures de stock', roles: ['VENDEUR'], aVenir: true },
  { chemin: '/preparation', libelle: 'À préparer', roles: ['PREPARATION'], aVenir: true },
  { chemin: '/livraisons', libelle: 'Mes livraisons', roles: ['LIVREUR'], aVenir: true },
  { chemin: '/historique-livraisons', libelle: 'Historique', roles: ['LIVREUR'], aVenir: true },
]

export const pagesDuRole = (role) => PAGES.filter((p) => p.roles.includes(role))

/** Page d'accueil apres connexion : la premiere du menu du role. */
export const accueilDuRole = (role) => pagesDuRole(role)[0]?.chemin ?? '/connexion'

export const roleAutorise = (role, chemin) =>
  PAGES.some((p) => p.roles.includes(role) && (chemin === p.chemin || chemin.startsWith(`${p.chemin}/`)))
