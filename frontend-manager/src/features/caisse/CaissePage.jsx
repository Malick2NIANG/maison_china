import { useCallback, useEffect, useRef, useState } from 'react'
import { urlPhoto } from '../../api/client.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { formatFcfa } from '../../utils/format.js'
import {
  ajouter, caisseApi, changerQuantite, corpsVente, messageEncaissement, MOYENS_COMPTOIR, nombreArticles,
  QUANTITE_MAX, retirer, TAILLE_CATALOGUE, totalPanier,
} from './caisse.js'

const LIBELLE_MOYEN = Object.fromEntries(MOYENS_COMPTOIR.map((m) => [m.valeur, m.libelle]))

/** Catalogue en lecture seule : recherche + domaine ; une rupture reste visible mais non ajoutable. */
function Catalogue({ panier, onAjouter, rafraichir }) {
  const [domaines, setDomaines] = useState([])
  const [q, setQ] = useState('')
  const [domaineId, setDomaineId] = useState('')
  const [resultat, setResultat] = useState(null)
  const [erreur, setErreur] = useState(null)

  useEffect(() => { caisseApi.domaines().then(setDomaines).catch(() => {}) }, [])

  useEffect(() => {
    let annule = false
    const minuteur = setTimeout(() => {
      caisseApi.produits({ q: q.trim(), domaineId })
        .then((r) => { if (!annule) { setResultat(r); setErreur(null) } })
        .catch((e) => { if (!annule) setErreur(e) })
    }, q ? 250 : 0)
    return () => { annule = true; clearTimeout(minuteur) }
  }, [q, domaineId, rafraichir])

  const quantiteAuPanier = (id) => panier.find((l) => l.produitId === id)?.quantite ?? 0

  return (
    <section className="caisse-catalogue" aria-label="Catalogue">
      <div className="caisse-filtres">
        <input type="search" placeholder="Rechercher un produit…" aria-label="Rechercher un produit"
          value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Domaine" value={domaineId} onChange={(e) => setDomaineId(e.target.value)}>
          <option value="">Tous les domaines</option>
          {domaines.map((d) => <option key={d.id} value={d.id}>{d.nom}</option>)}
        </select>
      </div>
      {erreur && <p className="erreur" role="alert">{erreur.message}</p>}
      {resultat && resultat.contenu.length === 0 && <p className="vide">Aucun produit ne correspond.</p>}
      {resultat && (
        <ul className="caisse-produits">
          {resultat.contenu.map((p) => {
            const auPanier = quantiteAuPanier(p.id)
            return (
              <li key={p.id} className={`caisse-produit${p.disponible ? '' : ' rupture'}`}>
                {p.photoUrl ? <img src={urlPhoto(p.photoUrl)} alt="" loading="lazy" width="56" height="56" /> : <span className="caisse-sans-photo" aria-hidden="true" />}
                <div className="caisse-produit-texte">
                  <span className="caisse-produit-nom">{p.nom}</span>
                  <span className="texte-secondaire">{p.domaineNom}</span>
                  <strong>{formatFcfa(p.prix)}</strong>
                </div>
                {p.disponible
                  ? <button className="bouton principal petit" onClick={() => onAjouter(p)} disabled={auPanier >= QUANTITE_MAX}
                      aria-label={`Ajouter ${p.nom}`}>{auPanier ? `+1 (${auPanier})` : 'Ajouter'}</button>
                  : <span className="badge-rupture">Rupture</span>}
              </li>
            )
          })}
        </ul>
      )}
      {resultat && resultat.totalElements > TAILLE_CATALOGUE && (
        <p className="bandeau">{resultat.totalElements - TAILLE_CATALOGUE} autre(s) produit(s) : affinez la recherche.</p>
      )}
    </section>
  )
}

/** Recu a l'ecran, construit depuis la reponse du serveur (prix et total font foi). */
function Recu({ vente, vendeur, onNouvelleVente }) {
  const bouton = useRef(null)
  useEffect(() => { bouton.current?.focus() }, [])
  return (
    <section className="recu" aria-label="Reçu">
      <p className="recu-statut" role="status">Vente enregistrée · articles remis au client</p>
      <h2>Vente n° {vente.id}</h2>
      <p className="texte-secondaire">
        {new Date(vente.creeLe).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })} · Vendeur : {vendeur}
      </p>
      <ul className="recu-lignes">
        {vente.lignes.map((l) => (
          <li key={l.produitId}><span>{l.quantite} × {l.nom}</span><span>{formatFcfa(l.montant)}</span></li>
        ))}
      </ul>
      <p className="recu-total"><span>Total</span><strong>{formatFcfa(vente.total)}</strong></p>
      <p>Payé : {LIBELLE_MOYEN[vente.moyenPaiement] ?? vente.moyenPaiement}</p>
      <button ref={bouton} className="bouton principal large" onClick={onNouvelleVente}>Nouvelle vente</button>
    </section>
  )
}

function Panier({ panier, setPanier, moyen, setMoyen, envoi, erreur, onEncaisser, onFermer }) {
  const total = totalPanier(panier)
  return (
    <section className="caisse-panier" aria-label="Panier">
      <div className="caisse-panier-entete">
        <h2>Panier</h2>
        {onFermer && <button className="bouton discret petit caisse-fermer" onClick={onFermer}>Fermer</button>}
      </div>
      {panier.length === 0 ? <p className="vide">Ajoutez des produits depuis le catalogue.</p> : (
        <ul className="caisse-lignes">
          {panier.map((l) => (
            <li key={l.produitId}>
              <span className="caisse-ligne-nom">{l.nom}</span>
              <div className="caisse-quantite" role="group" aria-label={`Quantité de ${l.nom}`}>
                <button className="bouton petit" onClick={() => setPanier((p) => changerQuantite(p, l.produitId, l.quantite - 1))}
                  aria-label={`Retirer un ${l.nom}`}>−</button>
                <span aria-live="polite">{l.quantite}</span>
                <button className="bouton petit" onClick={() => setPanier((p) => changerQuantite(p, l.produitId, l.quantite + 1))}
                  disabled={l.quantite >= QUANTITE_MAX} aria-label={`Ajouter un ${l.nom}`}>+</button>
              </div>
              <span className="caisse-ligne-montant">{formatFcfa(l.prix * l.quantite)}</span>
              <button className="bouton lien petit" onClick={() => setPanier((p) => retirer(p, l.produitId))}
                aria-label={`Supprimer ${l.nom} du panier`}>Supprimer</button>
            </li>
          ))}
        </ul>
      )}
      <fieldset className="caisse-moyens">
        <legend>Paiement</legend>
        {MOYENS_COMPTOIR.map((m) => (
          <label key={m.valeur} className={moyen === m.valeur ? 'choisi' : ''}>
            <input type="radio" name="moyen" value={m.valeur} checked={moyen === m.valeur} onChange={() => setMoyen(m.valeur)} />
            {m.libelle}
          </label>
        ))}
      </fieldset>
      {moyen !== 'ESPECES' && <p className="texte-secondaire">Le paiement doit être confirmé tout de suite ; sinon la vente est refusée.</p>}
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      <p className="recu-total"><span>Total</span><strong>{formatFcfa(total)}</strong></p>
      <button className="bouton principal large" onClick={onEncaisser} disabled={panier.length === 0 || envoi}>
        {envoi ? 'Encaissement…' : `Encaisser ${formatFcfa(total)}`}
      </button>
    </section>
  )
}

export default function CaissePage() {
  const { session } = useAuth()
  const [panier, setPanier] = useState([])
  const [moyen, setMoyen] = useState('ESPECES')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState(null)
  const [vente, setVente] = useState(null)
  const [panierOuvert, setPanierOuvert] = useState(false) // mobile : panneau du panier
  const [cle, setCle] = useState(0) // relit le catalogue apres une vente ou une rupture

  const encaisser = useCallback(async () => {
    setEnvoi(true)
    setErreur(null)
    try {
      const r = await caisseApi.encaisser(corpsVente(panier, moyen))
      setVente(r.commande)
      setPanier([])
      setPanierOuvert(false)
    } catch (e) {
      setErreur(messageEncaissement(e, panier))
      if (e.code === 'PRODUIT_INDISPONIBLE') setCle((k) => k + 1)
    } finally {
      setEnvoi(false)
    }
  }, [panier, moyen])

  const nouvelleVente = () => { setVente(null); setMoyen('ESPECES'); setErreur(null); setCle((k) => k + 1) }

  if (vente) {
    return (
      <>
        <div className="titre-page"><div><h1>Caisse</h1></div></div>
        <Recu vente={vente} vendeur={session?.identifiant} onNouvelleVente={nouvelleVente} />
      </>
    )
  }

  const total = totalPanier(panier)
  const articles = nombreArticles(panier)
  return (
    <>
      <div className="titre-page">
        <div>
          <h1>Caisse</h1>
          <p className="texte-secondaire">Vente au comptoir : le client repart avec ses articles.</p>
        </div>
      </div>
      <div className={`caisse${panierOuvert ? ' panier-ouvert' : ''}`}>
        <Catalogue rafraichir={cle} panier={panier} onAjouter={(p) => { setPanier((x) => ajouter(x, p)); setErreur(null) }} />
        <Panier panier={panier} setPanier={setPanier} moyen={moyen} setMoyen={setMoyen} envoi={envoi} erreur={erreur}
          onEncaisser={encaisser} onFermer={() => setPanierOuvert(false)} />
      </div>
      <div className="caisse-barre">
        <span>{articles} article{articles > 1 ? 's' : ''} · <strong>{formatFcfa(total)}</strong></span>
        <button className="bouton principal" onClick={() => setPanierOuvert(true)} disabled={articles === 0}>Voir le panier</button>
      </div>
    </>
  )
}
