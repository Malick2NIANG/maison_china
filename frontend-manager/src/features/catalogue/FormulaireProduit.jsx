import { useState } from 'react'
import Fenetre from '../../components/Fenetre.jsx'
import { catalogueApi } from '../../api/catalogue.js'
import { urlPhoto } from '../../api/client.js'
import { messageErreur } from './erreurs.js'

const TAILLE_MAX = 2 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** Creation / modification d'un produit, avec depot de photo. */
export default function FormulaireProduit({ produit, categorieId, categories, onEnregistrer, onFermer }) {
  const [champs, setChamps] = useState({
    nom: produit?.nom ?? '',
    description: produit?.description ?? '',
    prix: produit?.prix ?? '',
    categorieId: produit?.categorieId ?? categorieId,
    disponible: produit?.disponible ?? true,
    position: produit?.position ?? 0,
    photoUrl: produit?.photoUrl ?? null,
  })
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  const [depot, setDepot] = useState(false)
  const maj = (champ) => (e) => setChamps((c) => ({ ...c, [champ]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  async function choisirPhoto(e) {
    const fichier = e.target.files?.[0]
    e.target.value = ''
    if (!fichier) return
    if (!TYPES.includes(fichier.type)) return setErreur({ field: 'photo', message: 'Format accepté : JPEG, PNG ou WebP.' })
    if (fichier.size > TAILLE_MAX) return setErreur({ field: 'photo', message: 'Photo trop lourde : 2 Mo maximum.' })
    setDepot(true)
    setErreur(null)
    try {
      const { url } = await catalogueApi.deposerPhoto(fichier)
      setChamps((c) => ({ ...c, photoUrl: url }))
    } catch (err) {
      setErreur({ field: 'photo', message: err.message })
    } finally {
      setDepot(false)
    }
  }

  async function enregistrer(e) {
    e.preventDefault()
    const prix = Number(champs.prix)
    if (!champs.nom.trim()) return setErreur({ field: 'nom', message: 'Le nom est obligatoire' })
    if (!Number.isInteger(prix) || prix < 1) return setErreur({ field: 'prix', message: 'Prix en F CFA, nombre entier supérieur à 0' })
    setEnvoi(true)
    setErreur(null)
    try {
      await onEnregistrer({
        categorieId: Number(champs.categorieId),
        nom: champs.nom.trim(),
        description: champs.description,
        prix,
        photoUrl: champs.photoUrl,
        disponible: champs.disponible,
        position: Number(champs.position) || 0,
        version: produit?.version,
      })
    } catch (err) {
      setErreur({ field: err.field, message: messageErreur(err) })
      setEnvoi(false)
    }
  }

  const erreurChamp = (champ) => erreur?.field === champ && <span className="erreur-champ">{erreur.message}</span>
  const champsConnus = ['nom', 'prix', 'categorieId', 'description', 'photo', 'photoUrl']

  return (
    <Fenetre titre={produit ? 'Modifier le produit' : 'Nouveau produit'} onFermer={onFermer} large>
      <form onSubmit={enregistrer} noValidate className="formulaire-produit">
        <div className="photo-zone">
          {champs.photoUrl
            ? <img src={urlPhoto(champs.photoUrl)} alt="Photo du produit" className="photo-apercu" />
            : <div className="photo-apercu vide">Pas de photo</div>}
          <label className="bouton petit">
            {depot ? 'Envoi…' : champs.photoUrl ? 'Changer la photo' : 'Ajouter une photo'}
            <input type="file" accept={TYPES.join(',')} onChange={choisirPhoto} hidden disabled={depot} data-testid="champ-photo" />
          </label>
          {champs.photoUrl && <button type="button" className="bouton lien" onClick={() => setChamps((c) => ({ ...c, photoUrl: null }))}>Retirer la photo</button>}
          <small>JPEG, PNG ou WebP, 2 Mo max.</small>
          {erreurChamp('photo')}
          {erreurChamp('photoUrl')}
        </div>
        <div>
          <label className="champ">
            <span>Nom *</span>
            <input value={champs.nom} onChange={maj('nom')} maxLength={120} aria-invalid={erreur?.field === 'nom'} />
            <small>Une variante (taille, couleur, parfum) = une fiche séparée.</small>
            {erreurChamp('nom')}
          </label>
          <label className="champ court">
            <span>Prix (F CFA) *</span>
            <input type="number" min={1} step={1} inputMode="numeric" value={champs.prix} onChange={maj('prix')} aria-invalid={erreur?.field === 'prix'} />
            {erreurChamp('prix')}
          </label>
          <label className="champ">
            <span>Catégorie</span>
            <select value={champs.categorieId} onChange={maj('categorieId')}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.domaineNom} › {c.nom}</option>)}
            </select>
            {erreurChamp('categorieId')}
          </label>
          <label className="champ">
            <span>Description</span>
            <textarea value={champs.description ?? ''} onChange={maj('description')} maxLength={2000} rows={3} />
          </label>
          <div className="ligne-champs">
            <label className="case">
              <input type="checkbox" checked={champs.disponible} onChange={maj('disponible')} />
              Disponible (décocher = rupture)
            </label>
            <label className="champ court">
              <span>Ordre d'affichage</span>
              <input type="number" min={0} value={champs.position} onChange={maj('position')} />
            </label>
          </div>
        </div>
        {erreur && !champsConnus.includes(erreur.field) && <p className="erreur pleine-largeur" role="alert">{erreur.message}</p>}
        <footer className="actions-fenetre pleine-largeur">
          <button type="button" className="bouton" onClick={onFermer}>Annuler</button>
          <button className="bouton principal" disabled={envoi || depot}>{envoi ? 'Enregistrement…' : 'Enregistrer'}</button>
        </footer>
      </form>
    </Fenetre>
  )
}
