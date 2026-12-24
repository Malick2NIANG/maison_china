import { formatFcfa } from '../../utils/format.js'
import { ACTIONS, anciennete, LIBELLES_MOYEN, lignesParDomaine, nombreArticles } from './commandes.js'

/**
 * Fiche d'une commande pour les ecrans de traitement.
 * contact : affiche telephone et adresse completes (livraisons prises en charge).
 */
export default function CarteCommande({ commande: c, actions, enCours, onAction, contact = false, detailArticles = true }) {
  const n = nombreArticles(c)
  return (
    <article className="carte-commande" data-testid={`commande-${c.id}`} aria-labelledby={`titre-commande-${c.id}`}>
      <header className="carte-commande-entete">
        <h3 id={`titre-commande-${c.id}`}>Commande n° {c.id}</h3>
        <span className={`badge mode ${c.mode === 'LIVRAISON' ? 'livraison' : 'retrait'}`}>{c.mode === 'LIVRAISON' ? 'Livraison' : 'Retrait'}</span>
        <span className="texte-secondaire" title={new Date(c.creeLe).toLocaleString('fr-FR')}>{anciennete(c.creeLe)}</span>
      </header>
      <p className="carte-commande-client">
        <strong>{c.clientNom ?? 'Client comptoir'}</strong>
        {contact && c.clientTelephone && <> · <a href={`tel:${c.clientTelephone}`}>{c.clientTelephone}</a></>}
        <span className="texte-secondaire"> · {n} article{n > 1 ? 's' : ''}</span>
      </p>
      {c.mode === 'LIVRAISON' && c.adresseLivraison && (
        <p className="carte-commande-adresse"><span aria-hidden="true">📍</span> {c.adresseLivraison}</p>
      )}
      {c.note && <p className="carte-commande-note"><strong>Note du client :</strong> {c.note}</p>}
      {detailArticles && (
        <div className="carte-commande-articles">
          {lignesParDomaine(c.lignes).map((g) => (
            <section key={g.domaineId} aria-label={g.domaineNom}>
              <h4>{g.domaineNom}</h4>
              <ul>
                {g.lignes.map((l) => (
                  <li key={l.produitId}><span className="quantite">{l.quantite} ×</span> <span>{l.nom}</span> <span className="texte-secondaire">{l.categorieNom}</span></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {contact && (
        <p className="carte-commande-paiement">
          Total {formatFcfa(c.total)} · {LIBELLES_MOYEN[c.moyenPaiement] ?? c.moyenPaiement}{' '}
          {c.statutPaiement === 'PAYE'
            ? <span className="badge paye">Déjà payé</span>
            : <span className="badge a-encaisser">À encaisser</span>}
        </p>
      )}
      {actions.length > 0 && (
        <div className="carte-commande-actions">
          {actions.map((a) => (
            <button key={a} className="bouton principal" disabled={enCours} onClick={() => onAction(c, a)}>
              {enCours ? 'Envoi…' : ACTIONS[a]}
            </button>
          ))}
        </div>
      )}
    </article>
  )
}
