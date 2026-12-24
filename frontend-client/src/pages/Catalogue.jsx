import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { catalogueApi } from '../api/client.js'
import CarteProduit from '../components/CarteProduit.jsx'
import { pluriel } from '../utils/format.js'
import { useDonnees } from '../utils/useDonnees.js'
import { lireFiltres, modifierFiltres, nombreFiltresActifs, TRIS } from './filtres.js'

function ChampPrix({ libelle, valeur, onValider }) {
  const [texte, setTexte] = useState(valeur ?? '')
  useEffect(() => { setTexte(valeur ?? '') }, [valeur])
  const valider = () => onValider(/^\d+$/.test(texte) ? Number(texte) : undefined)
  return (
    <label className="champ">
      <span>{libelle}</span>
      <input type="number" min={0} step={500} inputMode="numeric" value={texte} placeholder="F CFA"
        onChange={(e) => setTexte(e.target.value)} onBlur={valider} onKeyDown={(e) => e.key === 'Enter' && valider()} />
    </label>
  )
}

export default function Catalogue() {
  const [params, setParams] = useSearchParams()
  const filtre = lireFiltres(params)
  const [panneauOuvert, setPanneauOuvert] = useState(false)
  const changer = (changements) => setParams(modifierFiltres(params, changements))

  const arbre = useDonnees((signal) => catalogueApi.arbre({ signal }), [])
  const cle = JSON.stringify(filtre)
  const resultats = useDonnees((signal) => catalogueApi.produits(filtre, { signal }), [cle])

  const domaines = arbre.donnees?.domaines ?? []
  const domaine = domaines.find((d) => d.id === filtre.domaineId)
  const categorie = domaine?.categories.find((c) => c.id === filtre.categorieId)
  const page = resultats.donnees
  const titre = filtre.q ? `Résultats pour « ${filtre.q} »` : categorie?.nom ?? domaine?.nom ?? 'Tout le catalogue'
  const nbFiltres = nombreFiltresActifs(filtre)

  return (
    <div className="page-catalogue">
      <nav className="fil-ariane" aria-label="Fil d'Ariane">
        <Link to="/">Accueil</Link><span aria-hidden="true">›</span>
        {domaine ? <Link to="/catalogue">Catalogue</Link> : <span>Catalogue</span>}
        {domaine && <><span aria-hidden="true">›</span>{categorie ? <Link to={`/catalogue?domaineId=${domaine.id}`}>{domaine.nom}</Link> : <span>{domaine.nom}</span>}</>}
        {categorie && <><span aria-hidden="true">›</span><span>{categorie.nom}</span></>}
      </nav>

      <div className="catalogue-entete">
        <div>
          <h1>{titre}</h1>
          {page && <p className="aide" data-testid="nombre-resultats">{pluriel(page.totalElements, 'produit')}</p>}
        </div>
        <div className="catalogue-commandes">
          <button className="bouton bouton-filtres" onClick={() => setPanneauOuvert(true)} aria-expanded={panneauOuvert}>
            Filtres{nbFiltres > 0 && ` (${nbFiltres})`}
          </button>
          <label className="tri">
            <span>Trier par</span>
            <select value={filtre.tri ?? ''} onChange={(e) => changer({ tri: e.target.value })}>
              {TRIS.map((t) => <option key={t.valeur} value={t.valeur}>{t.libelle}</option>)}
            </select>
          </label>
        </div>
      </div>

      {domaine && domaine.categories.length > 0 && (
        <div className="puces" role="group" aria-label="Catégories">
          <button className={`puce${!filtre.categorieId ? ' active' : ''}`} onClick={() => changer({ categorieId: undefined })}>Tout {domaine.nom}</button>
          {domaine.categories.map((c) => (
            <button key={c.id} className={`puce${c.id === filtre.categorieId ? ' active' : ''}`} onClick={() => changer({ categorieId: c.id })}>{c.nom}</button>
          ))}
        </div>
      )}

      <div className="catalogue-corps">
        <aside className={`panneau-filtres${panneauOuvert ? ' ouvert' : ''}`} aria-label="Filtres">
          <div className="panneau-entete">
            <h2>Filtres</h2>
            <button className="bouton discret" onClick={() => setPanneauOuvert(false)} aria-label="Fermer les filtres">✕</button>
          </div>
          <label className="champ">
            <span>Domaine</span>
            <select value={filtre.domaineId ?? ''} onChange={(e) => changer({ domaineId: e.target.value })}>
              <option value="">Tous les domaines</option>
              {domaines.map((d) => <option key={d.id} value={d.id}>{d.nom}</option>)}
            </select>
          </label>
          <label className="champ">
            <span>Catégorie</span>
            <select value={filtre.categorieId ?? ''} onChange={(e) => changer({ categorieId: e.target.value })} disabled={!domaine}>
              <option value="">{domaine ? 'Toutes les catégories' : 'Choisissez un domaine'}</option>
              {domaine?.categories.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </select>
          </label>
          <div className="ligne-prix">
            <ChampPrix libelle="Prix min" valeur={filtre.prixMin} onValider={(v) => changer({ prixMin: v })} />
            <ChampPrix libelle="Prix max" valeur={filtre.prixMax} onValider={(v) => changer({ prixMax: v })} />
          </div>
          <label className="case">
            <input type="checkbox" checked={!!filtre.disponible} onChange={(e) => changer({ disponible: e.target.checked })} />
            En stock uniquement
          </label>
          {nbFiltres > 0 && (
            <button className="bouton lien" onClick={() => setParams(filtre.q ? { q: filtre.q } : {})}>Effacer les filtres</button>
          )}
          <button className="bouton principal large voir-resultats" onClick={() => setPanneauOuvert(false)}>
            Voir {page ? pluriel(page.totalElements, 'produit') : 'les produits'}
          </button>
        </aside>
        {panneauOuvert && <div className="voile" onClick={() => setPanneauOuvert(false)} />}

        <section className="resultats" aria-live="polite" aria-busy={resultats.chargement}>
          {resultats.erreur && <p className="erreur" role="alert">{resultats.erreur.message}</p>}
          {!page && resultats.chargement && <div className="grille-produits">{Array.from({ length: 8 }, (_, i) => <div key={i} className="carte-produit squelette" />)}</div>}
          {page?.contenu.length === 0 && (
            <div className="vide">
              <p>Aucun produit ne correspond à votre recherche.</p>
              <button className="bouton" onClick={() => setParams({})}>Voir tout le catalogue</button>
            </div>
          )}
          {page?.contenu.length > 0 && (
            <div className={`grille-produits${resultats.chargement ? ' en-cours' : ''}`}>
              {page.contenu.map((p) => <CarteProduit key={p.id} produit={p} />)}
            </div>
          )}
          {page?.totalPages > 1 && (
            <nav className="pagination" aria-label="Pagination">
              <button className="bouton" disabled={filtre.page === 0} onClick={() => changer({ page: filtre.page - 1 || undefined })}>Précédent</button>
              <span>Page {filtre.page + 1} sur {page.totalPages}</span>
              <button className="bouton" disabled={filtre.page + 1 >= page.totalPages} onClick={() => changer({ page: filtre.page + 1 })}>Suivant</button>
            </nav>
          )}
        </section>
      </div>
    </div>
  )
}
