import { QUANTITE_MAX } from '../panier/panier.js'

/** Selecteur de quantite - / nombre / + (1 a 50). */
export default function Quantite({ valeur, onChange, libelle = 'Quantité', min = 1 }) {
  return (
    <div className="quantite" role="group" aria-label={libelle}>
      <button type="button" onClick={() => onChange(valeur - 1)} disabled={valeur <= min} aria-label="Diminuer la quantité">−</button>
      <input
        type="number" inputMode="numeric" min={min} max={QUANTITE_MAX} value={valeur} aria-label={libelle}
        onChange={(e) => { const n = parseInt(e.target.value, 10); if (n >= 1) onChange(Math.min(n, QUANTITE_MAX)) }}
      />
      <button type="button" onClick={() => onChange(valeur + 1)} disabled={valeur >= QUANTITE_MAX} aria-label="Augmenter la quantité">+</button>
    </div>
  )
}
