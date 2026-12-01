import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import Aplicacion from './App'
import { ProveedorSesion } from './context/ContextoSesion'
import { ProveedorCuenta } from './context/ContextoCuenta'
import { ProveedorCatalogo } from './context/ContextoCatalogo'
import { ProveedorCompra } from './context/ContextoCompra'
import './styles/global.css'

const temaGuardado = localStorage.getItem('film-zone-theme')
const temaInicial = temaGuardado === 'dark' || temaGuardado === 'light'
  ? temaGuardado
  : window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'

document.documentElement.dataset.theme = temaInicial

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ProveedorSesion>
        <ProveedorCatalogo>
          <ProveedorCuenta>
            <ProveedorCompra>
              <Aplicacion />
            </ProveedorCompra>
          </ProveedorCuenta>
        </ProveedorCatalogo>
      </ProveedorSesion>
    </BrowserRouter>
  </StrictMode>,
)
