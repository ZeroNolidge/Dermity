import '@fontsource-variable/fredoka'
import '@fontsource-variable/figtree'
import { createRoot } from 'react-dom/client'
import App from './App'
import './style.css'

createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && !('claude' in window) && location.protocol === 'https:') navigator.serviceWorker?.register('./sw.js').catch(() => {})
