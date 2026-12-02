import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'vazirmatn/Vazirmatn-font-face.css'
import './styles.css'
import App from './App'
import { registerServiceWorker } from './lib/reminders'
import { initNativeBack } from './lib/native'

registerServiceWorker()
initNativeBack()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
