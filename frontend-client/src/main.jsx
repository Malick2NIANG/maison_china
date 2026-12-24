import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { NotificationProvider } from './components/Notification.jsx'
import { PanierProvider } from './panier/PanierContext.jsx'
import './styles/app.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <PanierProvider>
        <NotificationProvider>
          <App />
        </NotificationProvider>
      </PanierProvider>
    </BrowserRouter>
  </StrictMode>,
)
