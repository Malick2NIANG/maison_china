/** Messages lisibles pour les codes d'erreur du catalogue (le message serveur sinon). */
export function messageErreur(err) {
  if (err.code === 'VERSION_CONFLICT') return 'Cette fiche a été modifiée entre-temps (autre poste ou autre onglet). Fermez, la liste sera rechargée, puis recommencez.'
  return err.message
}
