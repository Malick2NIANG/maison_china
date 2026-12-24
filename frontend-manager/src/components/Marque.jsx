import logo from '../assets/logo.webp'

export default function Marque({ compacte = false }) {
  return (
    <div className={`marque${compacte ? ' compacte' : ''}`}>
      <img className="marque-logo" src={logo} alt="" width="40" height="40" />
      <span className="marque-nom">Maison <strong>China</strong>{!compacte && <small>Manager</small>}</span>
    </div>
  )
}
