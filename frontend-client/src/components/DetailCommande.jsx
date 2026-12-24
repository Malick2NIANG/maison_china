import { libelleMoyen } from '../commandes/commandes.js'
import { formatFcfa } from '../utils/format.js'

/** Lignes, recapitulatif par domaine et totaux d'une commande (vue de suivi de l'API). */
export default function DetailCommande({ commande }) {
  const paiement = commande.statutPaiement === 'PAYE' ? 'payé' : commande.statutPaiement === 'ECHOUE' ? 'échoué' : 'en attente'
  return (
    <section className="detail-commande" aria-label="Détail de la commande">
      <p className="aide">
        {commande.mode === 'LIVRAISON' ? 'Livraison à domicile' : 'Retrait en boutique'} · {libelleMoyen(commande.moyenPaiement)} ({paiement})
      </p>
      <ul className="lignes-commande">
        {commande.lignes.map((l) => (
          <li key={l.produitId}>
            <span>{l.quantite} × {l.nom} <span className="aide">· {l.domaineNom}</span></span>
            <span>{formatFcfa(l.montant)}</span>
          </li>
        ))}
      </ul>
      <ul className="recap-domaines recap-frais">
        {commande.domaines.length > 1 && commande.domaines.map((d) => (
          <li key={d.domaineId} className="aide"><span>{d.domaineNom}</span><span>{formatFcfa(d.sousTotal)}</span></li>
        ))}
        <li><span>Sous-total</span><span>{formatFcfa(commande.sousTotal)}</span></li>
        <li><span>{commande.mode === 'LIVRAISON' ? 'Livraison' : 'Retrait en boutique'}</span><span>{commande.fraisLivraison ? formatFcfa(commande.fraisLivraison) : 'Gratuit'}</span></li>
      </ul>
      <p className="recap-total"><span>Total</span><strong data-testid="total-confirme">{formatFcfa(commande.total)}</strong></p>
    </section>
  )
}
