import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import logo from '../assets/logo.webp'
import { usePanier } from '../panier/PanierContext.jsx'

export default function EnTete() {
  const { recap } = usePanier()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  useEffect(() => { setQ(params.get('q') ?? '') }, [params])

  function rechercher(e) {
    e.preventDefault()
    navigate(q.trim() ? `/catalogue?q=${encodeURIComponent(q.trim())}` : '/catalogue')
  }

  return (
    <header className="entete">
      <div className="entete-ligne">
        <Link to="/" className="marque" aria-label="Maison China, accueil">
          <img className="marque-logo" src={logo} alt="" width="40" height="40" />
          <span className="marque-nom">Maison <strong>China</strong></span>
        </Link>
        <form className="recherche" role="search" onSubmit={rechercher}>
          <input type="search" placeholder="Rechercher un produit…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un produit" />
          <button className="bouton principal" aria-label="Lancer la recherche">Rechercher</button>
        </form>
        <Link to="/panier" className="lien-panier" aria-label={`Panier, ${recap.nombreArticles} article${recap.nombreArticles > 1 ? 's' : ''}`}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM5.2 4l.4 2H21l-2 8H7.4l.4 2H19v2H6.2L3.6 4H1V2h3.8l.4 2Z"/></svg>
          <span>Panier</span>
          {recap.nombreArticles > 0 && <span className="pastille" data-testid="compteur-panier">{recap.nombreArticles}</span>}
        </Link>
      </div>
      <nav className="entete-liens" aria-label="Navigation principale">
        <Link to="/catalogue">Tout le catalogue</Link>
        <Link to="/catalogue?disponible=true">En stock</Link>
        <Link to="/catalogue?tri=recent">Nouveautés</Link>
        <Link to="/suivi">Suivre une commande</Link>
      </nav>
    </header>
  )
}
