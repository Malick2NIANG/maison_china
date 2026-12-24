import { Route, Routes } from 'react-router-dom'
import Disposition from './components/Disposition.jsx'
import Accueil from './pages/Accueil.jsx'
import Catalogue from './pages/Catalogue.jsx'
import Commande from './pages/Commande.jsx'
import Confirmation from './pages/Confirmation.jsx'
import FicheProduit from './pages/FicheProduit.jsx'
import Introuvable from './pages/Introuvable.jsx'
import Panier from './pages/Panier.jsx'
import Suivi, { RechercheSuivi } from './pages/Suivi.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Disposition />}>
        <Route index element={<Accueil />} />
        <Route path="catalogue" element={<Catalogue />} />
        <Route path="produits/:id" element={<FicheProduit />} />
        <Route path="panier" element={<Panier />} />
        <Route path="commande" element={<Commande />} />
        <Route path="commande/confirmation/:id" element={<Confirmation />} />
        <Route path="suivi" element={<RechercheSuivi />} />
        <Route path="suivi/:id" element={<Suivi />} />
        <Route path="*" element={<Introuvable />} />
      </Route>
    </Routes>
  )
}
