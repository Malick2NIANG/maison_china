import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { catalogueApi } from '../../api/catalogue.js'
import { useNotifier } from '../../components/Notification.jsx'
import ActionsStatut from './ActionsStatut.jsx'
import BadgeStatut from './BadgeStatut.jsx'
import ChangementStatut from './ChangementStatut.jsx'
import FormulaireElement from './FormulaireElement.jsx'
import { useListe } from './useListe.js'

export default function DomainesPage() {
  const notifier = useNotifier()
  const [archives, setArchives] = useState(false)
  const charger = useCallback(() => catalogueApi.domaines(archives), [archives])
  const { donnees: domaines, erreur, recharger } = useListe(charger)
  const [formulaire, setFormulaire] = useState(null) // { element? }
  const [statut, setStatut] = useState(null) // { element, cible }

  const fermerFormulaire = () => { setFormulaire(null); recharger() }

  return (
    <section>
      <header className="titre-page">
        <div>
          <h1>Catalogue — Domaines</h1>
          <p className="aide">Les grands univers de la boutique. Un domaine contient des catégories, qui contiennent les produits.</p>
        </div>
        <button className="bouton principal" onClick={() => setFormulaire({})}>+ Nouveau domaine</button>
      </header>
      <label className="case filtre">
        <input type="checkbox" checked={archives} onChange={(e) => setArchives(e.target.checked)} /> Afficher les archivés
      </label>

      {erreur && <p className="erreur" role="alert">{erreur.message}</p>}
      {!domaines && !erreur && <p className="aide">Chargement…</p>}
      {domaines?.length === 0 && <p className="vide">Aucun domaine. Créez le premier, par exemple « Cosmétique ».</p>}
      {domaines?.length > 0 && (
        <table className="tableau">
          <thead>
            <tr><th>Domaine</th><th className="masquer-mobile">Description</th><th>Statut</th><th className="masquer-mobile">Ordre</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {domaines.map((d) => (
              <tr key={d.id} className={d.statut === 'ARCHIVE' ? 'archive' : ''}>
                <td><Link to={`/catalogue/domaines/${d.id}`} className="lien-fort">{d.nom}</Link></td>
                <td className="masquer-mobile texte-secondaire">{d.description}</td>
                <td><BadgeStatut statut={d.statut} /></td>
                <td className="masquer-mobile">{d.position}</td>
                <td className="cellule-actions"><div className="actions">
                  <Link className="bouton petit" to={`/catalogue/domaines/${d.id}`}>Catégories</Link>
                  <button className="bouton petit" onClick={() => setFormulaire({ element: d })}>Modifier</button>
                  <ActionsStatut statut={d.statut} onChoisir={(cible) => setStatut({ element: d, cible })} />
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {formulaire && (
        <FormulaireElement
          type="domaine"
          element={formulaire.element}
          onFermer={fermerFormulaire}
          onEnregistrer={async (saisie) => {
            if (formulaire.element) await catalogueApi.modifierDomaine(formulaire.element.id, saisie)
            else await catalogueApi.creerDomaine(saisie)
            notifier(formulaire.element ? 'Domaine modifié' : 'Domaine créé')
            fermerFormulaire()
          }}
        />
      )}
      {statut && (
        <ChangementStatut
          type="domaine"
          element={statut.element}
          cible={statut.cible}
          onFermer={() => setStatut(null)}
          onConfirmer={async () => {
            await catalogueApi.statutDomaine(statut.element.id, statut.cible)
            notifier('Statut du domaine mis à jour')
            setStatut(null)
            recharger()
          }}
        />
      )}
    </section>
  )
}
