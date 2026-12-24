import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { accueilDuRole, roleAutorise } from '../auth/roles.js'

/** Sans session : vers /connexion. Page hors du role : vers l'accueil du role. */
export default function RouteProtegee({ children }) {
  const { session } = useAuth()
  const { pathname } = useLocation()
  if (!session) return <Navigate to="/connexion" replace />
  if (!roleAutorise(session.role, pathname)) return <Navigate to={accueilDuRole(session.role)} replace />
  return children
}
