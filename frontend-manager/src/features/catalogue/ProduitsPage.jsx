import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { catalogueApi } from '../../api/catalogue.js'
import { urlPhoto } from '../../api/client.js'
import { useNotifier } from '../../components/Notification.jsx'
import { formatFcfa } from '../../utils/format.js'
import ActionsStatut from './ActionsStatut.jsx'
import BadgeStatut from './BadgeStatut.jsx'
import ChangementStatut from './ChangementStatut.jsx'
import FilAriane from './FilAriane.jsx'
import FormulaireProduit from './FormulaireProduit.jsx'
import { useListe } from './useListe.js'

const TAILLE_PAGE = 50

export default function ProduitsPage() {
  const categorieId = Number(useParams().categorieId)
  const notifier = useNotifier()
  const [archives, setArchives] = useState(false)
  const [recherche, setRecherche] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)

  // Recherche appliquee 300 ms apres la derniere frappe.
  useEffect(() => {
    const t = setTimeout(() => { setQ(recherche.trim()); setPage(0) }, 300)
    return () => clearTimeout(t)
  }, [recherche])

  const charger = useCallback(async () => {
    const [categorie, produits, categories] = await Promise.all([
      catalogueApi.categorie(categorieId),
      catalogueApi.produits({ categorieId, inclureArchives: archives, q, page, taille: TAILLE_PAGE }),
      catalogueApi.categories(undefined, false),
    ])
    const domaine = await catalogueApi.domaine(categorie.domaineId)
    return { categorie, domaine, produits, categories }
  }, [categorieId, archives, q, page])
  const { donnees, erreur, recharger } = useListe(charger)
  const [formulaire, setFormulaire] = useState(null)
  const [statut, setStatut] = useState(null)
  const fermerFormulaire = () => { setFormulaire(null); recharger() }

  async function basculerDisponibilite(p) {
    try {
      await catalogueApi.disponibilite(p.id, !p.disponible)
      notifier(p.disponible ? `« ${p.nom} » marqué en rupture` : `« ${p.nom} » de nouveau disponible`)
      recharger()
    } catch (e) {
      notifier(e.message, 'erreur')
    }
  }

  if (erreur) return <p className="erreur" role="alert">{erreur.message}</p>
  if (!donnees) return <p className="aide">Chargement…</p>
  const { categorie, domaine, produits, categories } = donnees
  const parentMasque = categorie.statut !== 'ACTIF' || domaine.statut !== 'ACTIF'
  const parentArchive = categorie.statut === 'ARCHIVE' || domaine.statut === 'ARCHIVE'

  return (
    <section>
      <FilAriane etapes={[
        { libelle: 'Domaines', lien: '/catalogue' },
        { libelle: domaine.nom, lien: `/catalogue/domaines/${domaine.id}` },
        { libelle: categorie.nom },
      ]} />
      <header className="titre-page">
        <div>
          <h1>{categorie.nom} <BadgeStatut statut={categorie.statut} /></h1>
          <p className="aide">{produits.totalElements} produit{produits.totalElements > 1 ? 's' : ''}{archives ? ' (archivés compris)' : ''}</p>
        </div>
        <button className="bouton principal" onClick={() => setFormulaire({})} disabled={parentArchive}>+ Nouveau produit</button>
      </header>
      {parentMasque && (
        <p className="bandeau">
          {domaine.statut !== 'ACTIF'
            ? `Le domaine « ${domaine.nom} » est ${domaine.statut === 'ARCHIVE' ? 'archivé' : 'inactif'}`
            : `Cette catégorie est ${categorie.statut === 'ARCHIVE' ? 'archivée' : 'inactive'}`}
          {' '}: ces produits sont masqués aux clients, quel que soit leur propre statut.
        </p>
      )}
      <div className="barre-filtres">
        <input type="search" placeholder="Rechercher un produit…" value={recherche} onChange={(e) => setRecherche(e.target.value)} aria-label="Rechercher un produit" />
        <label className="case">
          <input type="checkbox" checked={archives} onChange={(e) => { setArchives(e.target.checked); setPage(0) }} /> Afficher les archivés
        </label>
      </div>

      {produits.contenu.length === 0 && <p className="vide">{q ? 'Aucun produit ne correspond à la recherche.' : 'Aucun produit dans cette catégorie pour l\'instant.'}</p>}
      {produits.contenu.length > 0 && (
        <table className="tableau">
          <thead>
            <tr><th>Photo</th><th>Produit</th><th>Prix</th><th>Disponibilité</th><th>Statut</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {produits.contenu.map((p) => (
              <tr key={p.id} className={p.statut === 'ARCHIVE' ? 'archive' : ''}>
                <td>{p.photoUrl ? <img className="vignette" src={urlPhoto(p.photoUrl)} alt="" /> : <span className="vignette vide" />}</td>
                <td className="lien-fort">{p.nom}</td>
                <td className="nombre">{formatFcfa(p.prix)}</td>
                <td>
                  <button
                    className={`bascule ${p.disponible ? 'oui' : 'non'}`}
                    onClick={() => basculerDisponibilite(p)}
                    title={p.disponible ? 'Cliquer pour marquer en rupture' : 'Cliquer pour remettre disponible'}
                  >
                    {p.disponible ? 'Disponible' : 'Rupture'}
                  </button>
                </td>
                <td><BadgeStatut statut={p.statut} /></td>
                <td className="cellule-actions"><div className="actions">
                  <button className="bouton petit" onClick={() => setFormulaire({ produit: p })}>Modifier</button>
                  <ActionsStatut statut={p.statut} onChoisir={(cible) => setStatut({ element: p, cible })} />
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {produits.totalPages > 1 && (
        <nav className="pagination" aria-label="Pagination">
          <button className="bouton petit" disabled={page === 0} onClick={() => setPage(page - 1)}>Précédent</button>
          <span>Page {page + 1} / {produits.totalPages}</span>
          <button className="bouton petit" disabled={page + 1 >= produits.totalPages} onClick={() => setPage(page + 1)}>Suivant</button>
        </nav>
      )}

      {formulaire && (
        <FormulaireProduit
          produit={formulaire.produit}
          categorieId={categorieId}
          categories={categories.some((c) => c.id === categorieId) ? categories : [categorie, ...categories]}
          onFermer={fermerFormulaire}
          onEnregistrer={async (saisie) => {
            if (formulaire.produit) await catalogueApi.modifierProduit(formulaire.produit.id, saisie)
            else await catalogueApi.creerProduit(saisie)
            notifier(formulaire.produit ? 'Produit modifié' : 'Produit créé')
            fermerFormulaire()
          }}
        />
      )}
      {statut && (
        <ChangementStatut
          type="produit"
          element={statut.element}
          cible={statut.cible}
          onFermer={() => setStatut(null)}
          onConfirmer={async () => {
            await catalogueApi.statutProduit(statut.element.id, statut.cible)
            notifier('Statut du produit mis à jour')
            setStatut(null)
            recharger()
          }}
        />
      )}
    </section>
  )
}
