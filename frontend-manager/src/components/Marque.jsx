export default function Marque({ compacte = false }) {
  return (
    <div className={`marque${compacte ? ' compacte' : ''}`}>
      <span className="marque-logo" aria-hidden="true">MC</span>
      <span className="marque-nom">Maison <strong>Chine</strong>{!compacte && <small>Manager</small>}</span>
    </div>
  )
}
