import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './AccountWorkspace'
import { applyLanguageToDocument } from './i18n'

applyLanguageToDocument()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
