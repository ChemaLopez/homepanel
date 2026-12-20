import { createRoot } from 'react-dom/client'
import { App } from './App'
import './style.css'

const root = document.getElementById('root')
if (!root) throw Error('Falta el contenedor de HomePanel')
createRoot(root).render(<App />)
