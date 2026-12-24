import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext.jsx'
import Connexion from './auth/Connexion.jsx'
import { accueilDuRole, PAGES } from './auth/roles.js'
import Coquille from './components/Coquille.jsx'
import RouteProtegee from './components/RouteProtegee.jsx'
import CaissePage from './features/caisse/CaissePage.jsx'
import CategoriesPage from './features/catalogue/CategoriesPage.jsx'
import DomainesPage from './features/catalogue/DomainesPage.jsx'
import LivraisonsPage from './features/commandes/LivraisonsPage.jsx'
import PreparationPage from './features/commandes/PreparationPage.jsx'
import ProduitsPage from './features/catalogue/ProduitsPage.jsx'
import AVenir from './pages/AVenir.jsx'

function Accueil() {
  const { session } = useAuth()
  return <Navigate to={session ? accueilDuRole(session.role) : '/connexion'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<Connexion />} />
      <Route element={<RouteProtegee><Coquille /></RouteProtegee>}>
        <Route path="/catalogue" element={<DomainesPage />} />
        <Route path="/catalogue/domaines/:domaineId" element={<CategoriesPage />} />
        <Route path="/catalogue/categories/:categorieId" element={<ProduitsPage />} />
        <Route path="/caisse" element={<CaissePage />} />
        <Route path="/preparation" element={<PreparationPage />} />
        <Route path="/livraisons" element={<LivraisonsPage />} />
        {PAGES.filter((p) => p.aVenir).map((p) => <Route key={p.chemin} path={p.chemin} element={<AVenir />} />)}
      </Route>
      <Route path="*" element={<Accueil />} />
    </Routes>
  )
}
