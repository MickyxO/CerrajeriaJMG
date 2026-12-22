import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import LimiteError from './components/common/LimiteError.jsx'
import { instalarProteccionRuedaEnNumeros } from './utils/ruedaEnNumeros.js'

import { registerSW } from 'virtual:pwa-register'

registerSW({
  immediate: true,
})

instalarProteccionRuedaEnNumeros()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LimiteError pantallaCompleta>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </LimiteError>
  </StrictMode>,
)
