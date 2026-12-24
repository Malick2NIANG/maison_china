import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { catalogueApi } from '../api/client.js'
import { useNotifier } from '../components/Notification.jsx'
import Photo from '../components/Photo.jsx'
import Quantite from '../components/Quantite.jsx'
import { ligneDepuisProduit } from '../panier/panier.js'
import { usePanier } from '../panier/PanierContext.jsx'
import { formatFcfa } from '../utils/format.js'
import { useDonnees } from '../utils/useDonnees.js'
import Introuvable from './Introuvable.jsx'

export default function FicheProduit() {
  const { id } = useParams()
  const valide = /^\d+$/.test(id)
  const { donnees: produit, erreur, chargement } = useDonnees(
    (signal) => (valide ? catalogueApi.produit(id, { signal }) : Promise.reject(Object.assign(new Error(), { status: 404 }))),
    [id],
  )
  const [quantite, setQuantite] = useState(1)
  const { lignes, envoyer } = usePanier()
  const notifier = useNotifier()

  if (erreur?.status === 404) return <Introuvable titre="Ce produit n'est plus disponible" texte="Il a peut-être été retiré du catalogue." />
  if (erreur) return <p className="erreur" role="alert">{erreur.message}</p>
  if (chargement || !produit) return <div className="fiche squelette-fiche" aria-busy="true" />

  const dansPanier = lignes.find((l) => l.produitId === produit.id)?.quantite ?? 0
  function ajouter() {
    envoyer({ type: 'ajouter', ligne: ligneDepuisProduit(produit, quantite) })
    notifier(`${quantite} × « ${produit.nom} » ajouté au panier`)
    setQuantite(1)
  }

  return (
    <>
      <nav className="fil-ariane" aria-label="Fil d'Ariane">
        <Link to="/">Accueil</Link><span aria-hidden="true">›</span>
        <Link to={`/catalogue?domaineId=${produit.domaineId}`}>{produit.domaineNom}</Link><span aria-hidden="true">›</span>
        <Link to={`/catalogue?domaineId=${produit.domaineId}&categorieId=${produit.categorieId}`}>{produit.categorieNom}</Link>
      </nav>
      <article className="fiche">
        <div className="fiche-photo"><Photo produit={produit} /></div>
        <div className="fiche-infos">
          <h1>{produit.nom}</h1>
          <p className="fiche-prix">{formatFcfa(produit.prix)}</p>
          <p className={`statut-stock ${produit.disponible ? 'en-stock' : 'hors-stock'}`} data-testid="statut-stock">
            {produit.disponible ? 'En stock' : 'Rupture de stock'}
          </p>
          {produit.disponible ? (
            <div className="fiche-achat">
              <Quantite valeur={quantite} onChange={setQuantite} />
              <button className="bouton principal grand" onClick={ajouter}>Ajouter au panier</button>
            </div>
          ) : (
            <div className="fiche-achat">
              <button className="bouton principal grand" disabled>Ajouter au panier</button>
              <p className="aide">Ce produit revient bientôt. Repassez dans quelques jours.</p>
            </div>
          )}
          {dansPanier > 0 && <p className="aide">Déjà {dansPanier} dans votre <Link to="/panier">panier</Link>.</p>}
          {produit.description && (
            <section className="fiche-description">
              <h2>Description</h2>
              <p>{produit.description}</p>
            </section>
          )}
          <ul className="fiche-garanties">
            <li>Livraison à domicile ou retrait en boutique</li>
            <li>Paiement Wave, Orange Money, Mixx by Yas, carte ou espèces</li>
          </ul>
        </div>
      </article>
    </>
  )
}
