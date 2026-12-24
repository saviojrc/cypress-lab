import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/global.css'

const rootEl = document.getElementById('root')
if (!rootEl) throw new Error('Elemento #root não encontrado em index.html')

createRoot(rootEl).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
