import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { startLikes } from './likes'
import { read } from './taste'
import './index.css'

void startLikes(read().kept)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
