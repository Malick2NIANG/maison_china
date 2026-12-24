import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { LIBELLES_ROLES, pagesDuRole } from '../auth/roles.js'
import Marque from './Marque.jsx'

/** Coquille du back-office : menu adapte au role, compte connecte, deconnexion. */
export default function Coquille() {
  const { session, deconnecter } = useAuth()
  const [menuOuvert, setMenuOuvert] = useState(false)
  return (
    <div className="coquille">
      <header className="entete">
        <button className="bouton-menu" aria-label="Menu" aria-expanded={menuOuvert} onClick={() => setMenuOuvert((v) => !v)}>☰</button>
        <Marque compacte />
        <div className="compte">
          <span className="compte-nom">{session.identifiant}</span>
          <span className="badge role">{LIBELLES_ROLES[session.role]}</span>
          <button className="bouton discret" onClick={deconnecter}>Déconnexion</button>
        </div>
      </header>
      <nav className={`menu${menuOuvert ? ' ouvert' : ''}`} aria-label="Navigation principale">
        {pagesDuRole(session.role).map((p) => (
          <NavLink key={p.chemin} to={p.chemin} onClick={() => setMenuOuvert(false)}>
            {p.libelle}
            {p.aVenir && <span className="bientot">bientôt</span>}
          </NavLink>
        ))}
      </nav>
      <main className="contenu">
        <Outlet />
      </main>
    </div>
  )
}
