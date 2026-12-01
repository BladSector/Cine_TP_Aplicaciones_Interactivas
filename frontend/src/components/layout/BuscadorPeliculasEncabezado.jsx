import { Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  formatearFormatoFuncion,
  formatearIdioma,
  funcionComenzada,
  normalizarTexto,
  horaCorta,
} from '../../utils/formato'

function formatearFechaFuncion(valor) {
  if (!valor) return ''
  return new Date(`${valor}T00:00:00`).toLocaleDateString('es-AR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })
}

export default function BuscadorPeliculasEncabezado({ peliculasRecibidas, funcionesRecibidas, cargando }) {
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const referenciaContenedor = useRef(null)
  const referenciaSuperposicion = useRef(null)
  const referenciaEntrada = useRef(null)
  const [consulta, establecerConsulta] = useState('')
  const [resultadosAbiertos, establecerResultadosAbiertos] = useState(false)
  const [expandido, establecerExpandido] = useState(false)
  const [anclaje, establecerAnclaje] = useState(null)

  const resultados = useMemo(() => {
    const consultaNormalizada = normalizarTexto(consulta)
    if (!consultaNormalizada) return []

    return peliculasRecibidas
      .filter((pelicula) => normalizarTexto(pelicula.titulo).includes(consultaNormalizada))
      .map((pelicula) => ({
        pelicula,
        upcomingFunctions: funcionesRecibidas
          .filter((funcionItem) => funcionItem.peliculaId === pelicula.id && !funcionComenzada(funcionItem))
          .sort((primero, segundo) =>
            `${primero.fecha}T${primero.horario}`.localeCompare(`${segundo.fecha}T${segundo.horario}`),
          )
          .slice(0, 3),
      }))
      .sort((primero, segundo) => {
        const diferenciaDisponibilidad = Number(segundo.upcomingFunctions.length > 0)
          - Number(primero.upcomingFunctions.length > 0)
        return diferenciaDisponibilidad || primero.pelicula.titulo.localeCompare(segundo.pelicula.titulo, 'es')
      })
      .slice(0, 6)
  }, [funcionesRecibidas, peliculasRecibidas, consulta])

  useEffect(() => {
    function cerrarConClicExterno(evento) {
      const clicEnBoton = referenciaContenedor.current?.contains(evento.target)
      const clicEnSuperposicion = referenciaSuperposicion.current?.contains(evento.target)
      if (!clicEnBoton && !clicEnSuperposicion) cerrarBuscador()
    }

    document.addEventListener('mousedown', cerrarConClicExterno)
    return () => document.removeEventListener('mousedown', cerrarConClicExterno)
  }, [])

  useEffect(() => {
    if (expandido) referenciaEntrada.current?.focus({ preventScroll: true })
  }, [expandido])

  useEffect(() => {
    cerrarBuscador()
  }, [ubicacion.pathname])

  function cerrarBuscador() {
    establecerConsulta('')
    establecerResultadosAbiertos(false)
    establecerExpandido(false)
    establecerAnclaje(null)
  }

  function abrirPelicula(resultado) {
    cerrarBuscador()
    navegar(`/pelicula/${resultado.pelicula.id}`, {
      state: { selectedDate: resultado.upcomingFunctions[0]?.fecha },
    })
  }

  return (
    <>
      <div className={`header-search${expandido ? ' is-searching' : ''}`} ref={referenciaContenedor}>
        <button
          type="button"
          className="header-search__toggle"
          aria-label="Abrir buscador de películas"
          title="Buscar películas"
          tabIndex={expandido ? -1 : 0}
          onClick={(evento) => {
            const rectangulo = evento.currentTarget.getBoundingClientRect()
            establecerAnclaje({ top: rectangulo.top, right: window.innerWidth - rectangulo.right })
            establecerExpandido(true)
          }}
        >
          <Search size={20} aria-hidden="true" />
        </button>
      </div>

      {expandido && createPortal(
        <div
          className="header-search-portal"
          ref={referenciaSuperposicion}
          style={{
            '--search-field-top': `${anclaje?.top ?? 17}px`,
            '--search-field-right': `${anclaje?.right ?? 16}px`,
          }}
        >
          <div className="header-search__field">
            <Search className="header-search__icon" size={18} aria-hidden="true" />
            <input
              ref={referenciaEntrada}
              type="search"
              value={consulta}
              placeholder="Buscar películas"
              aria-label="Buscar películas y funciones"
              aria-expanded={resultadosAbiertos && Boolean(consulta.trim())}
              aria-controls="movie-search-results"
              onFocus={() => establecerResultadosAbiertos(Boolean(consulta.trim()))}
              onChange={(evento) => {
                establecerConsulta(evento.target.value)
                establecerResultadosAbiertos(Boolean(evento.target.value.trim()))
              }}
              onKeyDown={(evento) => {
                if (evento.key === 'Escape') cerrarBuscador()
              }}
            />
            <button
              type="button"
              className="header-search__clear"
              aria-label="Cerrar buscador"
              title="Cerrar buscador"
              onClick={cerrarBuscador}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {resultadosAbiertos && consulta.trim() && (
            <div id="movie-search-results" className="header-search__results">
              {cargando ? (
                <p className="header-search__message">Buscando películas…</p>
              ) : resultados.length === 0 ? (
                <p className="header-search__message">No encontramos películas con ese nombre.</p>
              ) : (
                resultados.map((resultado) => (
                  <button
                    key={resultado.pelicula.id}
                    type="button"
                    className="header-search__result"
                    aria-label={`Ver funciones de ${resultado.pelicula.titulo}`}
                    onClick={() => abrirPelicula(resultado)}
                  >
                    <span className="header-search__poster" aria-hidden="true">
                      {resultado.pelicula.portadaUrl ? (
                        <img src={resultado.pelicula.portadaUrl} alt="" />
                      ) : (
                        <span>{resultado.pelicula.titulo.slice(0, 1)}</span>
                      )}
                    </span>
                    <span className="header-search__result-body">
                      <span className="header-search__movie">
                        <strong>{resultado.pelicula.titulo}</strong>
                        <small>{resultado.pelicula.categoriaNombre}</small>
                      </span>
                      <span className="header-search__functions">
                        {resultado.upcomingFunctions.length > 0 ? (
                          resultado.upcomingFunctions.map((funcionItem) => (
                            <span key={funcionItem.id}>
                              {formatearFechaFuncion(funcionItem.fecha)} · {horaCorta(funcionItem.horario)} ·{' '}
                              {formatearFormatoFuncion(funcionItem.formato)} · {formatearIdioma(funcionItem.idioma)}
                            </span>
                          ))
                        ) : (
                          <span>Sin funciones próximas</span>
                        )}
                      </span>
                      <span className="header-search__action">Ver todas las funciones</span>
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>,
        document.body,
      )}
    </>
  )
}
