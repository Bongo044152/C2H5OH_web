import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { loadWorkspace } from './store/persistence'
import { startMonitoring } from './store/runtime'
import './styles/app.css'

loadWorkspace()
const stopMonitoring = startMonitoring()
if (import.meta.hot) import.meta.hot.dispose(stopMonitoring)
if (location.hash) history.replaceState(null, '', location.pathname + location.search)
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
