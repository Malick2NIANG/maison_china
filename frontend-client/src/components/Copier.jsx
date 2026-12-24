import { useNotifier } from './Notification.jsx'

/** Bouton « Copier » (presse-papiers), avec message de confirmation. */
export default function Copier({ texte, libelle = 'Copier', message = 'Copié' }) {
  const notifier = useNotifier()
  async function copier() {
    try {
      await navigator.clipboard.writeText(texte)
      notifier(message)
    } catch {
      notifier('Copie impossible : sélectionnez le texte à la main.')
    }
  }
  return <button type="button" className="bouton petit" onClick={copier}>{libelle}</button>
}
