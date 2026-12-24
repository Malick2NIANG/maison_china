import { createContext, useCallback, useContext, useState } from 'react'

const NotificationContext = createContext(() => {})

/** Petits messages de confirmation ("Produit enregistré") ou d'erreur, 4 secondes. */
export function NotificationProvider({ children }) {
  const [messages, setMessages] = useState([])
  const notifier = useCallback((texte, type = 'succes') => {
    const id = Math.random().toString(36).slice(2)
    setMessages((m) => [...m, { id, texte, type }])
    setTimeout(() => setMessages((m) => m.filter((x) => x.id !== id)), 4000)
  }, [])
  return (
    <NotificationContext.Provider value={notifier}>
      {children}
      <div className="notifications" aria-live="polite">
        {messages.map((m) => <div key={m.id} className={`notification ${m.type}`}>{m.texte}</div>)}
      </div>
    </NotificationContext.Provider>
  )
}

export const useNotifier = () => useContext(NotificationContext)
