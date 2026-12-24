import CarteCommande from './CarteCommande.jsx'
import { actionsAffichees, plusAnciennesDabord } from './commandes.js'
import EnTeteFile from './EnTeteFile.jsx'
import { useFiles } from './useFiles.js'

// Le retrait en boutique n'implique pas de livreur : seules les commandes en LIVRAISON.
const FILTRES = [{ statut: 'EN_LIVRAISON', mesLivraisons: true }, { statut: 'PRETE', mode: 'LIVRAISON' }]

export default function LivraisonsPage() {
  const { files, erreur, chargement, actualiseeA, enCours, agir, actualiser } = useFiles(FILTRES)
  const miennes = files ? plusAnciennesDabord(files[0].contenu) : []
  const pretes = files ? plusAnciennesDabord(files[1].contenu) : []
  return (
    <>
      <EnTeteFile titre="Mes livraisons" sousTitre="Prenez une commande prête, livrez-la, puis marquez-la livrée."
        chargement={chargement} actualiseeA={actualiseeA} onActualiser={actualiser} />
      {erreur && <p className="erreur" role="alert">{erreur.message}</p>}
      {files && (
        <>
          <section className="file" aria-label="En cours">
            <h2>En cours <span className="compteur">{files[0].totalElements}</span></h2>
            {miennes.length === 0 ? <p className="vide">Aucune livraison en cours. Prenez une commande ci-dessous.</p> : (
              <div className="grille-commandes">
                {miennes.map((c) => (
                  <CarteCommande key={c.id} commande={c} contact actions={actionsAffichees(c, ['LIVREE'])} enCours={enCours === c.id} onAction={agir} />
                ))}
              </div>
            )}
          </section>
          <section className="file" aria-label="Prêtes à livrer">
            <h2>Prêtes à livrer <span className="compteur">{files[1].totalElements}</span></h2>
            {pretes.length === 0 ? <p className="vide">Aucune commande prête à livrer pour l'instant.</p> : (
              <div className="grille-commandes">
                {pretes.map((c) => (
                  <CarteCommande key={c.id} commande={c} detailArticles={false} actions={actionsAffichees(c, ['EN_LIVRAISON'])} enCours={enCours === c.id} onAction={agir} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </>
  )
}
