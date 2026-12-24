import { useEffect, useRef } from 'react'

/** Fenetre modale accessible (Echap pour fermer, focus a l'ouverture). */
export default function Fenetre({ titre, onFermer, children, large = false }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.querySelector('input, select, textarea, button')?.focus()
    const echap = (e) => e.key === 'Escape' && onFermer()
    document.addEventListener('keydown', echap)
    return () => document.removeEventListener('keydown', echap)
  }, [onFermer])
  return (
    <div className="voile" onMouseDown={(e) => e.target === e.currentTarget && onFermer()}>
      <div className={`fenetre${large ? ' large' : ''}`} role="dialog" aria-modal="true" aria-label={titre} ref={ref}>
        <header>
          <h2>{titre}</h2>
          <button className="bouton discret" aria-label="Fermer" onClick={onFermer}>✕</button>
        </header>
        {children}
      </div>
    </div>
  )
}
