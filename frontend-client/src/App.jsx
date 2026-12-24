import { Route, Routes } from 'react-router-dom'
import Disposition from './components/Disposition.jsx'
import Accueil from './pages/Accueil.jsx'
import Catalogue from './pages/Catalogue.jsx'
import FicheProduit from './pages/FicheProduit.jsx'
import Introuvable from './pages/Introuvable.jsx'
import Panier from './pages/Panier.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Disposition />}>
        <Route index element={<Accueil />} />
        <Route path="catalogue" element={<Catalogue />} />
        <Route path="produits/:id" element={<FicheProduit />} />
        <Route path="panier" element={<Panier />} />
        <Route path="*" element={<Introuvable />} />
      </Route>
    </Routes>
  )
}
