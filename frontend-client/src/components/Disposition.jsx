import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import EnTete from './EnTete.jsx'
import PiedDePage from './PiedDePage.jsx'

export default function Disposition() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <>
      <EnTete />
      <main className="contenu"><Outlet /></main>
      <PiedDePage />
    </>
  )
}
