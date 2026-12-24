import { useLocation } from 'react-router-dom'
import { PAGES } from '../auth/roles.js'

export default function AVenir() {
  const { pathname } = useLocation()
  const page = PAGES.find((p) => p.chemin === pathname)
  return (
    <section className="a-venir">
      <h1>{page?.libelle ?? 'Page'}</h1>
      <p>Cet écran arrive dans une prochaine version de Maison China Manager.</p>
    </section>
  )
}
