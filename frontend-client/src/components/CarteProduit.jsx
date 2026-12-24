import { Link } from 'react-router-dom'
import { formatFcfa } from '../utils/format.js'
import { ligneDepuisProduit } from '../panier/panier.js'
import { usePanier } from '../panier/PanierContext.jsx'
import { useNotifier } from './Notification.jsx'
import Photo from './Photo.jsx'

export default function CarteProduit({ produit }) {
  const { envoyer } = usePanier()
  const notifier = useNotifier()
  return (
    <article className={`carte-produit${produit.disponible ? '' : ' rupture'}`}>
      <Link to={`/produits/${produit.id}`} className="carte-lien">
        <div className="carte-photo">
          <Photo produit={produit} />
          {!produit.disponible && <span className="etiquette-rupture">Rupture</span>}
        </div>
        <span className="carte-domaine">{produit.domaineNom}</span>
        <h3 className="carte-nom">{produit.nom}</h3>
        <span className="carte-prix">{formatFcfa(produit.prix)}</span>
      </Link>
      <button
        className="bouton principal petit"
        disabled={!produit.disponible}
        onClick={() => { envoyer({ type: 'ajouter', ligne: ligneDepuisProduit(produit) }); notifier(`« ${produit.nom} » ajouté au panier`) }}
        aria-label={produit.disponible ? `Ajouter ${produit.nom} au panier` : `${produit.nom} en rupture`}
      >
        {produit.disponible ? 'Ajouter' : 'Indisponible'}
      </button>
    </article>
  )
}
