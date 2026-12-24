import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { catalogueApi } from '../../api/catalogue.js'
import { useNotifier } from '../../components/Notification.jsx'
import ActionsStatut from './ActionsStatut.jsx'
import BadgeStatut from './BadgeStatut.jsx'
import ChangementStatut from './ChangementStatut.jsx'
import FilAriane from './FilAriane.jsx'
import FormulaireElement from './FormulaireElement.jsx'
import { useListe } from './useListe.js'

export default function CategoriesPage() {
  const domaineId = Number(useParams().domaineId)
  const notifier = useNotifier()
  const [archives, setArchives] = useState(false)
  const charger = useCallback(async () => {
    const [domaine, categories, domaines] = await Promise.all([
      catalogueApi.domaine(domaineId),
      catalogueApi.categories(domaineId, archives),
      catalogueApi.domaines(true),
    ])
    return { domaine, categories, domaines }
  }, [domaineId, archives])
  const { donnees, erreur, recharger } = useListe(charger)
  const [formulaire, setFormulaire] = useState(null)
  const [statut, setStatut] = useState(null)
  const fermerFormulaire = () => { setFormulaire(null); recharger() }

  if (erreur) return <p className="erreur" role="alert">{erreur.message}</p>
  if (!donnees) return <p className="aide">Chargement…</p>
  const { domaine, categories, domaines } = donnees

  return (
    <section>
      <FilAriane etapes={[{ libelle: 'Domaines', lien: '/catalogue' }, { libelle: domaine.nom }]} />
      <header className="titre-page">
        <div>
          <h1>{domaine.nom} <BadgeStatut statut={domaine.statut} /></h1>
          <p className="aide">Catégories du domaine. Cliquez sur une catégorie pour gérer ses produits.</p>
        </div>
        <button className="bouton principal" onClick={() => setFormulaire({})} disabled={domaine.statut === 'ARCHIVE'}>+ Nouvelle catégorie</button>
      </header>
      {domaine.statut !== 'ACTIF' && (
        <p className="bandeau">
          Ce domaine est {domaine.statut === 'ARCHIVE' ? 'archivé' : 'inactif'} : toutes ses catégories et tous ses produits
          sont masqués aux clients, quel que soit leur propre statut.
          {domaine.statut === 'ARCHIVE' && ' Restaurez-le depuis la liste des domaines pour y ajouter des catégories.'}
        </p>
      )}
      <label className="case filtre">
        <input type="checkbox" checked={archives} onChange={(e) => setArchives(e.target.checked)} /> Afficher les archivées
      </label>

      {categories.length === 0 && <p className="vide">Aucune catégorie dans ce domaine pour l'instant.</p>}
      {categories.length > 0 && (
        <table className="tableau">
          <thead>
            <tr><th>Catégorie</th><th className="masquer-mobile">Description</th><th>Statut</th><th className="masquer-mobile">Ordre</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className={c.statut === 'ARCHIVE' ? 'archive' : ''}>
                <td><Link to={`/catalogue/categories/${c.id}`} className="lien-fort">{c.nom}</Link></td>
                <td className="masquer-mobile texte-secondaire">{c.description}</td>
                <td><BadgeStatut statut={c.statut} /></td>
                <td className="masquer-mobile">{c.position}</td>
                <td className="cellule-actions"><div className="actions">
                  <Link className="bouton petit" to={`/catalogue/categories/${c.id}`}>Produits</Link>
                  <button className="bouton petit" onClick={() => setFormulaire({ element: c })}>Modifier</button>
                  <ActionsStatut statut={c.statut} onChoisir={(cible) => setStatut({ element: c, cible })} />
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {formulaire && (
        <FormulaireElement
          type="categorie"
          element={formulaire.element}
          domaineId={domaineId}
          domaines={domaines}
          onFermer={fermerFormulaire}
          onEnregistrer={async (saisie) => {
            if (formulaire.element) await catalogueApi.modifierCategorie(formulaire.element.id, saisie)
            else await catalogueApi.creerCategorie(saisie)
            notifier(formulaire.element ? 'Catégorie modifiée' : 'Catégorie créée')
            fermerFormulaire()
          }}
        />
      )}
      {statut && (
        <ChangementStatut
          type="categorie"
          element={statut.element}
          cible={statut.cible}
          onFermer={() => setStatut(null)}
          onConfirmer={async () => {
            await catalogueApi.statutCategorie(statut.element.id, statut.cible)
            notifier('Statut de la catégorie mis à jour')
            setStatut(null)
            recharger()
          }}
        />
      )}
    </section>
  )
}
