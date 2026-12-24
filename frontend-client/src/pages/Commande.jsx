import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { catalogueApi, commandesApi } from '../api/client.js'
import { CHAMP_API, construireSaisie, FORMULAIRE_VIDE, fraisPour, LIMITES, MOYENS_PAIEMENT, validerFormulaire } from '../commandes/commandes.js'
import { memoriser } from '../commandes/stockage.js'
import { usePanier } from '../panier/PanierContext.jsx'
import { useActualisation } from '../panier/useActualisation.js'
import { formatFcfa, pluriel } from '../utils/format.js'

const ORDRE_CHAMPS = ['mode', 'adresse', 'nom', 'telephone', 'moyenPaiement', 'note']

function Erreur({ id, texte }) {
  return texte ? <p className="erreur-champ" id={id} role="alert">{texte}</p> : null
}

export default function Commande() {
  useActualisation()
  const { lignes, envoyer, recap } = usePanier()
  const navigate = useNavigate()
  const [f, setF] = useState(FORMULAIRE_VIDE)
  const [erreurs, setErreurs] = useState({})
  const [erreurGenerale, setErreurGenerale] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  const formulaire = useRef(null)

  const changer = (champ) => (e) => {
    setF((x) => ({ ...x, [champ]: e.target.value }))
    if (erreurs[champ]) setErreurs((x) => ({ ...x, [champ]: undefined }))
  }

  // Commande envoyee : le panier est vide pendant la navigation vers la confirmation.
  if (lignes.length === 0 && envoi) return null
  if (lignes.length === 0) {
    return (
      <div className="introuvable">
        <h1>Votre panier est vide</h1>
        <p>Ajoutez des articles avant de passer commande.</p>
        <Link to="/catalogue" className="bouton principal">Découvrir le catalogue</Link>
      </div>
    )
  }
  const indisponibles = lignes.filter((l) => l.indisponible)
  if (indisponibles.length > 0) {
    return (
      <div className="introuvable">
        <h1>Un article n'est plus disponible</h1>
        <p>Retirez les articles indisponibles de votre panier pour commander.</p>
        <Link to="/panier" className="bouton principal">Revenir au panier</Link>
      </div>
    )
  }

  const frais = fraisPour(f.mode)
  const total = recap.total + frais

  function focaliser(errs) {
    const premier = ORDRE_CHAMPS.find((c) => errs[c])
    formulaire.current?.querySelector(`[name="${premier}"]`)?.focus()
  }

  async function produitsIndisponibles() {
    // Le serveur a refuse un produit : on relit tout le panier pour marquer les lignes concernees.
    const infos = await Promise.all(lignes.map((l) => catalogueApi.produit(l.produitId)
      .then((p) => [l.produitId, p]).catch((e) => (e.status === 404 ? [l.produitId, null] : undefined))))
    envoyer({ type: 'actualiser', infos: Object.fromEntries(infos.filter(Boolean)) })
  }

  async function valider(e) {
    e.preventDefault()
    if (envoi) return
    setErreurGenerale(null)
    const errs = validerFormulaire(f)
    setErreurs(errs)
    if (Object.keys(errs).length) { focaliser(errs); return }
    setEnvoi(true)
    try {
      const { commande, jetonSuivi } = await commandesApi.creer(construireSaisie(f, lignes))
      memoriser({ id: commande.id, jeton: jetonSuivi, creeLe: commande.creeLe, total: commande.total, mode: commande.mode })
      navigate(`/commande/confirmation/${commande.id}`, { replace: true, state: { commande, jeton: jetonSuivi } })
      envoyer({ type: 'vider' })
    } catch (err) {
      setEnvoi(false)
      const champ = CHAMP_API[err.field]
      if (champ) {
        setErreurs({ [champ]: err.message })
        focaliser({ [champ]: true })
      } else if (err.code === 'PRODUIT_INDISPONIBLE') {
        await produitsIndisponibles().catch(() => {})
      } else {
        setErreurGenerale(err.message)
      }
    }
  }

  const aide = (champ) => (erreurs[champ] ? { 'aria-invalid': true, 'aria-describedby': `erreur-${champ}` } : {})

  return (
    <>
      <nav className="fil-ariane" aria-label="Fil d'Ariane">
        <Link to="/panier">Panier</Link><span aria-hidden="true">›</span><span>Commande</span>
      </nav>
      <h1>Finaliser ma commande</h1>
      <form className="commande" onSubmit={valider} noValidate ref={formulaire}>
        <div className="commande-etapes">
          <fieldset className="bloc">
            <legend><span className="numero">1</span> Livraison ou retrait</legend>
            <div className="choix-cartes" role="radiogroup" aria-label="Mode de réception">
              {[
                { valeur: 'LIVRAISON', titre: 'Livraison à domicile', detail: `${formatFcfa(fraisPour('LIVRAISON'))}` },
                { valeur: 'RETRAIT', titre: 'Retrait en boutique', detail: 'Gratuit · Maison China, Pikine' },
              ].map((m) => (
                <label key={m.valeur} className={`choix-carte${f.mode === m.valeur ? ' choisi' : ''}`}>
                  <input type="radio" name="mode" value={m.valeur} checked={f.mode === m.valeur} onChange={changer('mode')} />
                  <span className="choix-titre">{m.titre}</span>
                  <span className="aide">{m.detail}</span>
                </label>
              ))}
            </div>
            {f.mode === 'LIVRAISON' && (
              <div className="champ">
                <label htmlFor="champ-adresse">Adresse de livraison</label>
                <textarea id="champ-adresse" name="adresse" rows={2} maxLength={LIMITES.adresse} value={f.adresse} onChange={changer('adresse')}
                  placeholder="Quartier, rue, repère (ex : Pikine Icotaf, près de la pharmacie)" autoComplete="street-address" {...aide('adresse')} />
                <Erreur id="erreur-adresse" texte={erreurs.adresse} />
              </div>
            )}
          </fieldset>

          <fieldset className="bloc">
            <legend><span className="numero">2</span> Vos coordonnées</legend>
            <p className="aide">Pas besoin de compte. Nous vous contactons à ce numéro au sujet de la commande.</p>
            <div className="champ">
              <label htmlFor="champ-nom">Nom complet</label>
              <input id="champ-nom" name="nom" maxLength={LIMITES.nom} value={f.nom} onChange={changer('nom')} autoComplete="name" {...aide('nom')} />
              <Erreur id="erreur-nom" texte={erreurs.nom} />
            </div>
            <div className="champ">
              <label htmlFor="champ-telephone">Téléphone</label>
              <input id="champ-telephone" name="telephone" type="tel" inputMode="tel" value={f.telephone} onChange={changer('telephone')}
                placeholder="77 123 45 67" autoComplete="tel" {...aide('telephone')} />
              <Erreur id="erreur-telephone" texte={erreurs.telephone} />
            </div>
            <div className="champ">
              <label htmlFor="champ-note">Note pour la boutique <span className="aide">(facultatif)</span></label>
              <textarea id="champ-note" name="note" rows={2} maxLength={LIMITES.note} value={f.note} onChange={changer('note')} {...aide('note')} />
              <Erreur id="erreur-note" texte={erreurs.note} />
            </div>
          </fieldset>

          <fieldset className="bloc">
            <legend><span className="numero">3</span> Paiement</legend>
            <div className="choix-cartes paiement" role="radiogroup" aria-label="Moyen de paiement" {...aide('moyenPaiement')}>
              {MOYENS_PAIEMENT.map((m) => (
                <label key={m.valeur} className={`choix-carte${f.moyenPaiement === m.valeur ? ' choisi' : ''}`}>
                  <input type="radio" name="moyenPaiement" value={m.valeur} checked={f.moyenPaiement === m.valeur} onChange={changer('moyenPaiement')} />
                  <span className="choix-titre">{m.libelle}</span>
                </label>
              ))}
            </div>
            <Erreur id="erreur-moyenPaiement" texte={erreurs.moyenPaiement} />
            <p className="alerte discrete">Paiement de démonstration : il est confirmé immédiatement, aucun débit réel n'est effectué.</p>
          </fieldset>
        </div>

        <aside className="recap" aria-label="Récapitulatif de la commande">
          <h2>Récapitulatif</h2>
          <ul className="recap-domaines" data-testid="recap-domaines">
            {recap.domaines.map((d) => (
              <li key={d.domaineId}>
                <span>{d.domaineNom} <span className="aide">({pluriel(d.nombreArticles, 'article')})</span></span>
                <span>{formatFcfa(d.sousTotal)}</span>
              </li>
            ))}
          </ul>
          <ul className="recap-domaines recap-frais">
            <li><span>Sous-total</span><span data-testid="sous-total">{formatFcfa(recap.total)}</span></li>
            <li><span>{f.mode === 'LIVRAISON' ? 'Livraison' : 'Retrait en boutique'}</span><span data-testid="frais">{frais ? formatFcfa(frais) : 'Gratuit'}</span></li>
          </ul>
          <p className="recap-total"><span>Total</span><strong data-testid="total-commande">{formatFcfa(total)}</strong></p>
          {erreurGenerale && <p className="erreur" role="alert">{erreurGenerale}</p>}
          <button className="bouton principal large grand" disabled={envoi} aria-busy={envoi}>
            {envoi ? 'Envoi en cours…' : `Payer ${formatFcfa(total)}`}
          </button>
          <p className="aide">Les prix sont confirmés par la boutique au moment de la commande.</p>
        </aside>
      </form>
    </>
  )
}
