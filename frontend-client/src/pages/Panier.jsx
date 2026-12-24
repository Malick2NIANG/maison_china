import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { catalogueApi } from '../api/client.js'
import Photo from '../components/Photo.jsx'
import Quantite from '../components/Quantite.jsx'
import { usePanier } from '../panier/PanierContext.jsx'
import { formatFcfa, pluriel } from '../utils/format.js'

/** Recharge chaque produit du panier : prix a jour, rupture, produit retire (404). */
function useActualisation() {
  const { lignes, envoyer } = usePanier()
  const aActualiser = useRef(lignes.map((l) => l.produitId)) // lignes presentes a l'ouverture
  useEffect(() => {
    const ids = aActualiser.current
    if (ids.length === 0) return
    let vivant = true
    Promise.all(ids.map((id) => catalogueApi.produit(id)
      .then((p) => [id, p])
      .catch((e) => (e.status === 404 ? [id, null] : undefined)))) // reseau : on garde la ligne telle quelle
      .then((res) => { if (vivant) envoyer({ type: 'actualiser', infos: Object.fromEntries(res.filter(Boolean)) }) })
    return () => { vivant = false }
  }, [envoyer])
}

export default function Panier() {
  useActualisation()
  const { lignes, envoyer, recap } = usePanier()

  if (lignes.length === 0) {
    return (
      <div className="introuvable">
        <h1>Votre panier est vide</h1>
        <p>Parcourez nos univers et ajoutez vos coups de cœur.</p>
        <Link to="/catalogue" className="bouton principal">Découvrir le catalogue</Link>
      </div>
    )
  }

  const indisponibles = lignes.filter((l) => l.indisponible)
  return (
    <>
      <h1>Mon panier <span className="aide">({pluriel(recap.nombreArticles, 'article')})</span></h1>
      <div className="panier">
        <section aria-label="Articles du panier">
          {indisponibles.length > 0 && (
            <p className="alerte" role="status">
              {indisponibles.length === 1 ? 'Un article n\'est plus disponible' : `${indisponibles.length} articles ne sont plus disponibles`} :
              {' '}il n'est pas compté dans le total. Retirez-le ou revenez plus tard.
            </p>
          )}
          <ul className="lignes-panier">
            {lignes.map((l) => (
              <li key={l.produitId} className={`ligne-panier${l.indisponible ? ' indisponible' : ''}`} data-testid="ligne-panier">
                <Link to={`/produits/${l.produitId}`} className="ligne-photo"><Photo produit={{ ...l, id: l.produitId }} /></Link>
                <div className="ligne-infos">
                  <span className="carte-domaine">{l.domaineNom} · {l.categorieNom}</span>
                  <Link to={`/produits/${l.produitId}`} className="ligne-nom">{l.nom}</Link>
                  <span className="aide">{formatFcfa(l.prix)} l'unité</span>
                  {l.indisponible && <span className="etiquette-rupture en-ligne">Indisponible</span>}
                </div>
                <div className="ligne-actions">
                  {!l.indisponible && (
                    <Quantite valeur={l.quantite} libelle={`Quantité de ${l.nom}`}
                      onChange={(q) => envoyer({ type: 'quantite', produitId: l.produitId, quantite: q })} />
                  )}
                  <strong className="ligne-montant">{l.indisponible ? '—' : formatFcfa(l.prix * l.quantite)}</strong>
                  <button className="bouton lien" onClick={() => envoyer({ type: 'retirer', produitId: l.produitId })} aria-label={`Retirer ${l.nom} du panier`}>Retirer</button>
                </div>
              </li>
            ))}
          </ul>
          <button className="bouton lien" onClick={() => envoyer({ type: 'vider' })}>Vider le panier</button>
        </section>

        <aside className="recap" aria-label="Récapitulatif">
          <h2>Récapitulatif</h2>
          <ul className="recap-domaines" data-testid="recap-domaines">
            {recap.domaines.map((d) => (
              <li key={d.domaineId}>
                <span>{d.domaineNom} <span className="aide">({pluriel(d.nombreArticles, 'article')})</span></span>
                <span>{formatFcfa(d.sousTotal)}</span>
              </li>
            ))}
          </ul>
          <p className="recap-total"><span>Total</span><strong data-testid="total-panier">{formatFcfa(recap.total)}</strong></p>
          <p className="aide">Hors frais de livraison (1 500 F CFA si livraison à domicile, gratuit en retrait boutique). Les prix sont confirmés au moment de la commande.</p>
          <button className="bouton principal large" disabled title="Bientôt disponible">Commander — bientôt disponible</button>
          <Link to="/catalogue" className="bouton large">Continuer mes achats</Link>
        </aside>
      </div>
    </>
  )
}
