// Fonts are served from this site, so visitors' browsers never contact Google Fonts.
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/500.css'
import '@fontsource/dm-sans/600.css'
import '@fontsource/dm-sans/700.css'
import '@fontsource/lora/400.css'
import '@fontsource/lora/500.css'
import '@fontsource/lora/600.css'
import '@fontsource/lora/700.css'
import React from 'react'
import ReactDOM from 'react-dom/client'
// AccountWorkspace loads the guest or account planner, then shows App (the planner screen).
import AccountWorkspace from './AccountWorkspace'
import { applyLanguageToDocument } from './i18n'

applyLanguageToDocument()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AccountWorkspace />
  </React.StrictMode>,
)
