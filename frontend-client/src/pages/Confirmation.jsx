import { Link, useLocation, useParams } from 'react-router-dom'
import { commandesApi } from '../api/client.js'
import Copier from '../components/Copier.jsx'
import DetailCommande from '../components/DetailCommande.jsx'
import { libelleStatut, lienSuivi } from '../commandes/commandes.js'
import { jetonMemorise } from '../commandes/stockage.js'
import { useDonnees } from '../utils/useDonnees.js'
import Introuvable from './Introuvable.jsx'

export default function Confirmation() {
  const id = Number(useParams().id)
  const { state } = useLocation()
  const jeton = state?.jeton ?? jetonMemorise(id)
  // Juste apres l'envoi : la commande arrive avec la navigation. Apres un rechargement : on la relit.
  const { donnees, erreur } = useDonnees(
    (signal) => (state?.commande?.id === id ? Promise.resolve(state.commande)
      : jeton ? commandesApi.suivi(id, jeton, { signal }) : Promise.reject(Object.assign(new Error(), { status: 404 }))),
    [id],
  )

  if (erreur) return <Introuvable titre="Commande introuvable" texte="Cette commande n'est pas enregistrée sur cet appareil. Utilisez votre numéro et votre code de suivi." />
  if (!donnees) return <div className="squelette squelette-fiche" aria-busy="true" />

  const lien = lienSuivi(window.location.origin, id, jeton)
  return (
    <div className="confirmation">
      <div className="confirmation-entete">
        <span className="pastille-ok" aria-hidden="true">✓</span>
        <h1>Merci, votre commande est enregistrée</h1>
        <p>Commande <strong data-testid="numero-commande">n° {donnees.id}</strong> · <span data-testid="statut-commande">{libelleStatut(donnees.statut, donnees.mode)}</span></p>
      </div>

      <section className="bloc code-suivi" aria-labelledby="titre-suivi">
        <h2 id="titre-suivi">Votre code de suivi</h2>
        <p className="aide">Il permet de suivre votre commande sans compte. Il est enregistré sur cet appareil ; pour suivre depuis un autre téléphone, copiez le lien ou notez le code.</p>
        <div className="code-ligne">
          <code data-testid="jeton-suivi">{jeton}</code>
          <Copier texte={jeton} libelle="Copier le code" message="Code de suivi copié" />
        </div>
        <div className="actions-suivi">
          <Link to={`/suivi/${id}`} className="bouton principal">Suivre ma commande</Link>
          <Copier texte={lien} libelle="Copier le lien de suivi" message="Lien de suivi copié" />
        </div>
      </section>

      <DetailCommande commande={donnees} />
      <Link to="/catalogue" className="bouton large">Continuer mes achats</Link>
    </div>
  )
}
