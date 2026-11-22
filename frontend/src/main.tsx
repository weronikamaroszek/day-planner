import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './AccountWorkspace'
import { language, t } from './i18n'

// Screen readers and the browser's spell check use the page language.
document.documentElement.lang = language
document.title = t.appTitle

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
