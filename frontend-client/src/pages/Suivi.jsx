import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { commandesApi } from '../api/client.js'
import DetailCommande from '../components/DetailCommande.jsx'
import { etapesSuivi, jetonDuFragment, libelleStatut } from '../commandes/commandes.js'
import { commandesMemorisees, jetonMemorise, memoriser } from '../commandes/stockage.js'
import { formatFcfa } from '../utils/format.js'
import { useDonnees } from '../utils/useDonnees.js'

const heure = (iso) => new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function FormulaireSuivi({ idInitial = '', message }) {
  const navigate = useNavigate()
  const [id, setId] = useState(String(idInitial))
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState(null)
  function envoyer(e) {
    e.preventDefault()
    const jeton = jetonDuFragment(code)
    if (!/^\d+$/.test(id.trim())) return setErreur('Indiquez le numéro de commande (ex : 1001).')
    if (!jeton) return setErreur('Code de suivi invalide : copiez-le tel quel depuis la confirmation.')
    navigate(`/suivi/${id.trim()}#${encodeURIComponent(jeton)}`)
  }
  return (
    <form className="bloc formulaire-suivi" onSubmit={envoyer} noValidate>
      {message && <p className="erreur" role="alert">{message}</p>}
      <label className="champ"><span>Numéro de commande</span>
        <input name="numero" inputMode="numeric" value={id} onChange={(e) => setId(e.target.value)} placeholder="1001" />
      </label>
      <label className="champ"><span>Code de suivi</span>
        <input name="code" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" spellCheck={false} />
      </label>
      {erreur && <p className="erreur-champ" role="alert">{erreur}</p>}
      <button className="bouton principal">Suivre</button>
    </form>
  )
}

/** /suivi : saisie du numero et du code, et commandes passees depuis cet appareil. */
export function RechercheSuivi() {
  const recentes = commandesMemorisees()
  return (
    <div className="page-etroite">
      <h1>Suivre une commande</h1>
      {recentes.length > 0 && (
        <section aria-labelledby="titre-recentes">
          <h2 id="titre-recentes">Mes commandes sur cet appareil</h2>
          <ul className="liste-commandes">
            {recentes.map((c) => (
              <li key={c.id}>
                <Link to={`/suivi/${c.id}`}>Commande n° {c.id}</Link>
                <span className="aide">{c.creeLe ? heure(c.creeLe) : ''}{c.total ? ` · ${formatFcfa(c.total)}` : ''}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <h2>Avec un numéro et un code</h2>
      <FormulaireSuivi />
    </div>
  )
}

/** /suivi/:id (#jeton facultatif) : statut actuel, lu a la demande (pas de temps reel). */
export default function Suivi() {
  // Une instance par commande : le jeton lu au montage ne passe pas d'une commande a l'autre.
  return <SuiviCommande key={useParams().id} />
}

function SuiviCommande() {
  const id = Number(useParams().id)
  const { hash } = useLocation()
  const navigate = useNavigate()
  const jeton = jetonDuFragment(hash) ?? jetonMemorise(id)
  const [rafraichir, setRafraichir] = useState(0)
  const { donnees: c, erreur, chargement } = useDonnees(
    (signal) => (jeton ? commandesApi.suivi(id, jeton, { signal }).then((cmd) => {
      // Lien ouvert depuis un autre appareil : on garde le code ici et on le retire de la barre d'adresse.
      if (hash) { memoriser({ id: cmd.id, jeton, creeLe: cmd.creeLe, total: cmd.total, mode: cmd.mode }); navigate(`/suivi/${id}`, { replace: true }) }
      return cmd
    }) : Promise.resolve(null)),
    [id, jeton, rafraichir],
  )

  if (!jeton) return <div className="page-etroite"><h1>Suivre la commande n° {id}</h1><FormulaireSuivi idInitial={id} /></div>
  if (erreur?.status === 404) {
    return <div className="page-etroite"><h1>Commande introuvable</h1><FormulaireSuivi idInitial={id} message="Vérifiez le numéro de commande et le code de suivi." /></div>
  }
  if (erreur) return <p className="erreur" role="alert">{erreur.message}</p>
  if (!c) return <div className="squelette squelette-fiche" aria-busy="true" />

  const etapes = etapesSuivi(c.mode, c.statut, c.etapes)
  return (
    <div className="page-etroite">
      <h1>Commande n° {c.id}</h1>
      <p className={`statut-commande statut-${c.statut.toLowerCase()}`} data-testid="statut-suivi">{libelleStatut(c.statut, c.mode)}</p>
      {c.statut === 'ANNULEE' ? (
        <p className="alerte">Cette commande a été annulée par la boutique. Si vous aviez payé, vous serez contacté pour le remboursement.</p>
      ) : (
        <ol className="frise" aria-label="Étapes de la commande">
          {etapes.map((e) => (
            <li key={e.statut} className={e.etat} aria-current={e.etat === 'courant' ? 'step' : undefined}>
              <span className="frise-point" aria-hidden="true" />
              <span className="frise-texte">{e.libelle}{e.horodatage && <span className="aide"> · {heure(e.horodatage)}</span>}</span>
            </li>
          ))}
        </ol>
      )}
      <button className="bouton" onClick={() => setRafraichir((n) => n + 1)} disabled={chargement}>
        {chargement ? 'Actualisation…' : 'Actualiser le statut'}
      </button>
      <DetailCommande commande={c} />
      <Link to="/suivi" className="bouton lien">Suivre une autre commande</Link>
    </div>
  )
}
