import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import PanelAccesoCompra from '../cuenta/PanelAccesoCompra'
import CarritoActivo from './CarritoActivo'
import BuscadorPeliculasEncabezado from './BuscadorPeliculasEncabezado'
import MenuUsuario from './MenuUsuario'

export default function AccionesEncabezado({ peliculasRecibidas, funcionesRecibidas, cargando }) {
  const [tema, establecerTema] = useState(
    () => document.documentElement.dataset.theme || 'light',
  )
  const [accesoAbierto, establecerAccesoAbierto] = useState(false)

  useEffect(() => {
    document.documentElement.dataset.theme = tema
    localStorage.setItem('film-zone-theme', tema)
  }, [tema])

  return (
    <>
      <div className="header-utility">
        <BuscadorPeliculasEncabezado peliculasRecibidas={peliculasRecibidas} funcionesRecibidas={funcionesRecibidas} cargando={cargando} />
        <CarritoActivo />

        <button
          type="button"
          className="theme-toggle"
          aria-label={tema === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'}
          title={tema === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          onClick={() => establecerTema((actual) => (actual === 'dark' ? 'light' : 'dark'))}
        >
          {tema === 'dark'
            ? <Sun size={20} aria-hidden="true" />
            : <Moon size={20} aria-hidden="true" />}
        </button>

        <div className="header-actions">
          <MenuUsuario alIngresar={() => establecerAccesoAbierto(true)} />
        </div>
      </div>

      <PanelAccesoCompra
        abierto={accesoAbierto}
        compra={false}
        alCerrar={() => establecerAccesoAbierto(false)}
        alCompletar={() => establecerAccesoAbierto(false)}
      />
    </>
  )
}
