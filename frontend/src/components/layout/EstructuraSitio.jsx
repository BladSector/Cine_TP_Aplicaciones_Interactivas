import { Menu, X } from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useSesion } from '../../context/ContextoSesion'
import { useCatalogo } from '../../context/ContextoCatalogo'
import IndicadorCarga from '../common/IndicadorCarga'
import LimiteErroresRuta from '../common/LimiteErroresRuta'
import AccionesEncabezado from './AccionesEncabezado'
import AvisoReservaVencida from './AvisoReservaVencida'
import PieSitio from './PieSitio'

export default function EstructuraSitio() {
  const { cargando: cargandoAutenticacion } = useSesion()
  const { peliculas, funciones, cargando } = useCatalogo()
  const ubicacion = useLocation()
  const [navegacionAbierta, establecerNavegacionAbierta] = useState(false)

  useEffect(() => {
    establecerNavegacionAbierta(false)
  }, [ubicacion.pathname])

  if (cargandoAutenticacion) return <IndicadorCarga />

  return (
    <div className="site">
      <header
        className="site-header"
        onClickCapture={(evento) => {
          if (evento.target.closest('.header-utility')) establecerNavegacionAbierta(false)
        }}
      >
        <div className="site-header__inner">
          <NavLink to="/" className="brand" aria-label="Film Zone: ver cartelera">
            <span className="brand__word">Film</span>
            <span className="brand__word brand__word--accent">Zone</span>
          </NavLink>

          <button
            type="button"
            className="mobile-nav-toggle"
            aria-label={navegacionAbierta ? 'Cerrar menú principal' : 'Abrir menú principal'}
            aria-expanded={navegacionAbierta}
            aria-controls="site-navigation"
            onClick={() => establecerNavegacionAbierta((actual) => !actual)}
          >
            {navegacionAbierta
              ? <X size={22} aria-hidden="true" />
              : <Menu size={22} aria-hidden="true" />}
          </button>

          <nav
            id="site-navigation"
            className={`site-nav ${navegacionAbierta ? 'is-open' : ''}`}
            aria-label="Principal"
          >
            <NavLink to="/" className="btn-cartelera" onClick={() => establecerNavegacionAbierta(false)} end>
              Cartelera
            </NavLink>
            <NavLink to="/catalogo" onClick={() => establecerNavegacionAbierta(false)}>Películas</NavLink>
            <NavLink to="/candy" onClick={() => establecerNavegacionAbierta(false)}>Candy</NavLink>
            <NavLink to="/club" onClick={() => establecerNavegacionAbierta(false)}>Club Film Zone</NavLink>
          </nav>

          <AccionesEncabezado peliculasRecibidas={peliculas} funcionesRecibidas={funciones} cargando={cargando} />
        </div>
      </header>

      <main className="site-main">
        <LimiteErroresRuta key={ubicacion.pathname}>
          <Suspense fallback={<IndicadorCarga />}>
            <Outlet />
          </Suspense>
        </LimiteErroresRuta>
      </main>

      <AvisoReservaVencida />
      <PieSitio />
    </div>
  )
}
