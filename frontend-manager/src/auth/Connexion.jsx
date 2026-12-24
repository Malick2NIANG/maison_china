import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import { accueilDuRole } from './roles.js'
import Marque from '../components/Marque.jsx'

/**
 * Connexion du personnel, en deux etapes si besoin : un compte cree avec un
 * mot de passe temporaire doit le remplacer avant d'ouvrir sa session.
 */
export default function Connexion() {
  const { session, expiree, connecter, changerMotDePasseTemporaire } = useAuth()
  const [identifiant, setIdentifiant] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [temporaire, setTemporaire] = useState(null) // { identifiant, motDePasse } en attente de changement
  const [nouveau, setNouveau] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  if (session) return <Navigate to={accueilDuRole(session.role)} replace />

  async function seConnecter(e) {
    e.preventDefault()
    setErreur(null)
    setEnvoi(true)
    try {
      const r = await connecter(identifiant.trim(), motDePasse)
      if (r.doitChangerMotDePasse) setTemporaire({ identifiant: identifiant.trim(), motDePasse })
    } catch (err) {
      setErreur(err.code === 'INVALID_CREDENTIALS' ? 'Identifiant ou mot de passe incorrect.' : err.message)
    } finally {
      setEnvoi(false)
    }
  }

  async function changer(e) {
    e.preventDefault()
    setErreur(null)
    if (nouveau.length < 8) return setErreur('Le nouveau mot de passe doit contenir au moins 8 caractères.')
    if (nouveau !== confirmation) return setErreur('Les deux mots de passe ne correspondent pas.')
    setEnvoi(true)
    try {
      await changerMotDePasseTemporaire(temporaire.identifiant, temporaire.motDePasse, nouveau)
    } catch (err) {
      setErreur(err.message)
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <main className="connexion">
      <div className="connexion-carte">
        <Marque />
        {!temporaire ? (
          <form onSubmit={seConnecter} noValidate>
            <h1>Connexion</h1>
            <p className="aide">Espace réservé au personnel de Maison Chine.</p>
            {expiree && <p className="info" role="status">Votre session a expiré. Reconnectez-vous.</p>}
            <label className="champ">
              <span>Identifiant</span>
              <input value={identifiant} onChange={(e) => setIdentifiant(e.target.value)} autoComplete="username" required autoFocus />
            </label>
            <label className="champ">
              <span>Mot de passe</span>
              <input type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} autoComplete="current-password" required />
            </label>
            {erreur && <p className="erreur" role="alert">{erreur}</p>}
            <button className="bouton principal large" disabled={envoi || !identifiant || !motDePasse}>
              {envoi ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>
        ) : (
          <form onSubmit={changer} noValidate>
            <h1>Choisissez votre mot de passe</h1>
            <p className="aide">
              Bienvenue <strong>{temporaire.identifiant}</strong>. Vous vous êtes connecté avec un mot de passe
              temporaire : choisissez maintenant votre mot de passe personnel (8 caractères minimum).
            </p>
            <label className="champ">
              <span>Nouveau mot de passe</span>
              <input type="password" value={nouveau} onChange={(e) => setNouveau(e.target.value)} autoComplete="new-password" autoFocus />
            </label>
            <label className="champ">
              <span>Confirmer le mot de passe</span>
              <input type="password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="new-password" />
            </label>
            {erreur && <p className="erreur" role="alert">{erreur}</p>}
            <button className="bouton principal large" disabled={envoi}>{envoi ? 'Enregistrement…' : 'Enregistrer et continuer'}</button>
            <button type="button" className="bouton lien" onClick={() => { setTemporaire(null); setErreur(null) }}>Retour</button>
          </form>
        )}
      </div>
    </main>
  )
}
