import { Link } from 'react-router-dom'

export default function FilAriane({ etapes }) {
  return (
    <nav className="fil-ariane" aria-label="Fil d'Ariane">
      {etapes.map((e, i) => (
        <span key={i}>
          {i > 0 && <span className="separateur" aria-hidden="true">›</span>}
          {e.lien ? <Link to={e.lien}>{e.libelle}</Link> : <span aria-current="page">{e.libelle}</span>}
        </span>
      ))}
    </nav>
  )
}
