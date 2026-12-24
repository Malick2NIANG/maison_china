import { createContext, useCallback, useContext, useState } from 'react'

const NotificationContext = createContext(() => {})

export function NotificationProvider({ children }) {
  const [messages, setMessages] = useState([])
  const notifier = useCallback((texte) => {
    const id = Math.random().toString(36).slice(2)
    setMessages((m) => [...m.slice(-2), { id, texte }])
    setTimeout(() => setMessages((m) => m.filter((x) => x.id !== id)), 3000)
  }, [])
  return (
    <NotificationContext.Provider value={notifier}>
      {children}
      <div className="notifications" aria-live="polite">
        {messages.map((m) => <div key={m.id} className="notification">{m.texte}</div>)}
      </div>
    </NotificationContext.Provider>
  )
}

export const useNotifier = () => useContext(NotificationContext)
