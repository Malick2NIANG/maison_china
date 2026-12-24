import { Link } from 'react-router-dom'

export default function Introuvable({ titre = 'Page introuvable', texte = "Cette page n'existe pas ou n'existe plus." }) {
  return (
    <div className="introuvable">
      <h1>{titre}</h1>
      <p>{texte}</p>
      <Link to="/catalogue" className="bouton principal">Parcourir le catalogue</Link>
    </div>
  )
}
