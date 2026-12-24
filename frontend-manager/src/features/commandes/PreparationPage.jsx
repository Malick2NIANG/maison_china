import CarteCommande from './CarteCommande.jsx'
import { actionsAffichees, plusAnciennesDabord, TAILLE_FILE } from './commandes.js'
import EnTeteFile from './EnTeteFile.jsx'
import { useFiles } from './useFiles.js'

const FILTRES = [{ statut: 'EN_PREPARATION' }, { statut: 'PAYEE' }]
const PERMISES = ['EN_PREPARATION', 'PRETE']

function Section({ titre, page, vide, enCours, agir }) {
  const commandes = plusAnciennesDabord(page.contenu)
  return (
    <section className="file" aria-label={titre}>
      <h2>{titre} <span className="compteur">{page.totalElements}</span></h2>
      {commandes.length === 0 ? <p className="vide">{vide}</p> : (
        <div className="grille-commandes">
          {commandes.map((c) => (
            <CarteCommande key={c.id} commande={c} actions={actionsAffichees(c, PERMISES)} enCours={enCours === c.id} onAction={agir} />
          ))}
        </div>
      )}
      {page.totalElements > TAILLE_FILE && <p className="bandeau">{page.totalElements - TAILLE_FILE} commande(s) plus récente(s) non affichée(s) : traitez d'abord celles-ci.</p>}
    </section>
  )
}

export default function PreparationPage() {
  const { files, erreur, chargement, actualiseeA, enCours, agir, actualiser } = useFiles(FILTRES)
  return (
    <>
      <EnTeteFile titre="À préparer" sousTitre="Commandes payées, des plus anciennes aux plus récentes."
        chargement={chargement} actualiseeA={actualiseeA} onActualiser={actualiser} />
      {erreur && <p className="erreur" role="alert">{erreur.message}</p>}
      {files && (
        <>
          <Section titre="En préparation" page={files[0]} vide="Aucune commande en cours de préparation." enCours={enCours} agir={agir} />
          <Section titre="À préparer" page={files[1]} vide="Aucune commande à préparer pour l'instant." enCours={enCours} agir={agir} />
        </>
      )}
    </>
  )
}
