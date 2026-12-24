import { Link } from 'react-router-dom'
import { CONTACT } from '../utils/contact.js'
import { ICONES_RESEAUX } from '../utils/reseaux.js'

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
          <ul className="pied-reseaux" aria-label="Réseaux sociaux">
            {ICONES_RESEAUX.map(({ nom, chemin }) => {
              const url = CONTACT.reseaux[nom]
              const icone = <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d={chemin} fill="currentColor" /></svg>
              return (
                <li key={nom}>
                  {url
                    ? <a href={url} target="_blank" rel="noopener noreferrer" aria-label={nom}>{icone}</a>
                    : <span role="img" aria-label={`${nom} (bientôt disponible)`} title={`${nom} : bientôt disponible`}>{icone}</span>}
                </li>
              )
            })}
          </ul>
        </address>
        <nav className="pied-liens" aria-label="Aide">
          <Link to="/suivi">Suivre une commande</Link>
          <Link to="/catalogue">Tout le catalogue</Link>
        </nav>
      </div>
      <p className="pied-copyright">© {new Date().getFullYear()} Maison China. Tous droits réservés.</p>
    </footer>
  )
}
