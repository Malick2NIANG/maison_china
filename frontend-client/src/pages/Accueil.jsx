import { Link } from 'react-router-dom'
import { catalogueApi } from '../api/client.js'
import facade from '../assets/facade-maison-chine.jpg'
import CarteProduit from '../components/CarteProduit.jsx'
import { pluriel, teinte } from '../utils/format.js'
import { useDonnees } from '../utils/useDonnees.js'

export default function Accueil() {
  const arbre = useDonnees((signal) => catalogueApi.arbre({ signal }), [])
  const nouveautes = useDonnees((signal) => catalogueApi.produits({ tri: 'recent', taille: 8, disponible: true }, { signal }), [])
  const domaines = arbre.donnees?.domaines ?? []

  return (
    <>
      <section className="banniere">
        <img className="banniere-photo" src={facade} alt="Façade de l'immeuble Maison Chine à Pikine" width="726" height="1280" />
        <div className="banniere-texte">
          <p className="banniere-sur">Maison Chine · Pikine</p>
          <h1><span>Fini les voyages en Chine, </span><span>tout est déjà là.</span></h1>
          <p>Cosmétique, habillement, électronique, maison, accessoires… tout réuni en un seul endroit, livré chez vous ou à retirer en boutique.</p>
          <Link to="/catalogue" className="bouton principal grand">Voir tout le catalogue</Link>
        </div>
      </section>

      <section aria-labelledby="titre-domaines">
        <h2 id="titre-domaines" className="titre-section">Nos univers</h2>
        {arbre.erreur && <p className="erreur" role="alert">{arbre.erreur.message}</p>}
        {arbre.chargement && <div className="grille-domaines">{[1, 2, 3, 4, 5].map((i) => <div key={i} className="tuile-domaine squelette" />)}</div>}
        {!arbre.chargement && domaines.length === 0 && !arbre.erreur && <p className="vide">Le catalogue arrive très bientôt.</p>}
        <div className="grille-domaines">
          {domaines.map((d) => {
            const nb = d.categories.reduce((s, c) => s + c.nombreProduits, 0)
            return (
              <Link key={d.id} to={`/catalogue?domaineId=${d.id}`} className="tuile-domaine" style={{ background: teinte(d.id) }}>
                <span className="tuile-nom">{d.nom}</span>
                <span className="tuile-detail">{pluriel(nb, 'produit')}</span>
                <span className="tuile-categories">{d.categories.slice(0, 3).map((c) => c.nom).join(' · ')}</span>
              </Link>
            )
          })}
        </div>
      </section>

      {nouveautes.donnees?.contenu.length > 0 && (
        <section aria-labelledby="titre-nouveautes">
          <div className="titre-section-ligne">
            <h2 id="titre-nouveautes" className="titre-section">Nouveautés</h2>
            <Link to="/catalogue?tri=recent">Tout voir</Link>
          </div>
          <div className="grille-produits">
            {nouveautes.donnees.contenu.map((p) => <CarteProduit key={p.id} produit={p} />)}
          </div>
        </section>
      )}
    </>
  )
}
