import { Link } from 'react-router-dom'
import { CONTACT } from '../utils/contact.js'

export default function PiedDePage() {
  return (
    <footer className="pied">
      <div className="pied-colonnes">
        <div>
          <p className="slogan">Fini les voyages en Chine, tout est déjà là.</p>
          <p>Livraison à domicile ou retrait en boutique.</p>
        </div>
        <address className="pied-contact" aria-label="Nous contacter">
          <p><span className="pied-libelle">Adresse</span> {CONTACT.adresse}</p>
          <p><span className="pied-libelle">Téléphone</span> <span data-testid="telephone-boutique">{CONTACT.telephone}</span></p>
          <p className="pied-discret">Réseaux sociaux à venir</p>
        </address>
        <nav className="pied-liens" aria-label="Aide">
          <Link to="/suivi">Suivre une commande</Link>
          <Link to="/catalogue">Tout le catalogue</Link>
        </nav>
      </div>
      <p className="pied-copyright">© {new Date().getFullYear()} Maison Chine. Tous droits réservés.</p>
    </footer>
  )
}
