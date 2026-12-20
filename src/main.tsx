import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// Mounted on <body> so the page is header, main and footer with no wrapper in between.
createRoot(document.body).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
