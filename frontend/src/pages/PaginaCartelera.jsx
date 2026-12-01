import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SelectorFechas from '../components/cartelera/SelectorFechas'
import FiltrosCatalogo from '../components/cartelera/FiltrosCatalogo'
import TarjetaPelicula from '../components/cartelera/TarjetaPelicula'
import { useCatalogo } from '../context/ContextoCatalogo'
import { useCompra } from '../context/ContextoCompra'
import { funcionComenzada, valorHoy } from '../utils/formato'

import GaleriaAcordeon from '../components/cartelera/GaleriaAcordeon'
import PanelAccesoCompra from '../components/cuenta/PanelAccesoCompra'
import DialogoConfirmacion from '../components/common/DialogoConfirmacion'
import { useSesion } from '../context/ContextoSesion'
import IndicadorCarga from '../components/common/IndicadorCarga'

export default function PaginaCartelera({ modoCatalogo = false }) {
  const navegar = useNavigate()

  const { peliculas, funciones, categorias, cargando, error } = useCatalogo()
  const { espectador, esEspectador } = useSesion()
  const {
    borrador,
    iniciarCompraPelicula,
    tieneCompraActiva,
    rutaContinuacion,
    cancelarCompraActiva,
  } = useCompra()
  const [fechaSeleccionada, establecerFechaSeleccionada] = useState(valorHoy())
  const [categoriaId, establecerCategoriaId] = useState('')
  const [formato, establecerFormato] = useState('')
  const [idioma, establecerIdioma] = useState('')
  const [idPeliculaPendiente, establecerIdPeliculaPendiente] = useState(null)
  const [reemplazoPendiente, establecerReemplazoPendiente] = useState(null)
  const [reemplazandoCompra, establecerReemplazandoCompra] = useState(false)

  // 1. Calculamos las películas destacadas para el carrusel
  const peliculasDestacadas = useMemo(() => {
    const idsPeliculasDisponibles = new Set(
      funciones
        .filter((funcionItem) => funcionItem.fecha === fechaSeleccionada && !funcionComenzada(funcionItem))
        .map((funcionItem) => funcionItem.peliculaId),
    )

    return peliculas
      .filter((pelicula) => idsPeliculasDisponibles.has(pelicula.id) && pelicula.portadaUrl)
      .slice(0, 5)
      .map((pelicula) => ({
        image: pelicula.portadaUrl,
        etiqueta: pelicula.titulo,
        alt: `Portada de ${pelicula.titulo}`,
        link: `/pelicula/${pelicula.id}`,
      }))
  }, [peliculas, funciones, fechaSeleccionada])

  // 2. Calculamos la lista principal de películas filtradas
  const peliculasConFunciones = useMemo(() => {
    return peliculas
      .filter((pelicula) => !categoriaId || String(pelicula.categoriaId) === categoriaId)
      .map((pelicula) => {
        const funcionesPelicula = funciones.filter((funcionItem) => {
          if (funcionItem.peliculaId !== pelicula.id) return false
          if (!modoCatalogo && funcionItem.fecha !== fechaSeleccionada) return false
          if (funcionComenzada(funcionItem)) return false
          if (formato && funcionItem.formato !== formato) return false
          if (idioma && funcionItem.idioma !== idioma) return false
          return true
        })
        return { pelicula, funcionesRecibidas: funcionesPelicula }
      })
      .filter((elementoItem) => elementoItem.funcionesRecibidas.length > 0 || (modoCatalogo && !formato && !idioma))
  }, [peliculas, funciones, fechaSeleccionada, categoriaId, formato, idioma, modoCatalogo])

  function iniciarCompra(pelicula, funcionItem) {
    iniciarCompraPelicula(pelicula.id, funcionItem.id)
    if (!esEspectador || !espectador.emailVerificado) {
      establecerIdPeliculaPendiente(pelicula.id)
      return
    }
    navegar(`/compra/${pelicula.id}/butacas`)
  }

  function seleccionarFuncion(pelicula, funcionItem) {
    if (tieneCompraActiva && borrador.functionId === funcionItem.id) {
      navegar(rutaContinuacion)
      return
    }
    if (tieneCompraActiva) {
      establecerReemplazoPendiente({ pelicula, funcionItem })
      return
    }
    iniciarCompra(pelicula, funcionItem)
  }

  async function reemplazarCompraActiva() {
    if (!reemplazoPendiente) return
    establecerReemplazandoCompra(true)
    try {
      await cancelarCompraActiva()
      const siguienteCompra = reemplazoPendiente
      establecerReemplazoPendiente(null)
      iniciarCompra(siguienteCompra.pelicula, siguienteCompra.funcionItem)
    } finally {
      establecerReemplazandoCompra(false)
    }
  }

  // 3. LA BARRERA DEL HÁMSTER
  // Si los datos están cargando, detenemos el renderizado normal y mostramos la pantalla completa
  if (cargando) {
    return <IndicadorCarga />
  }

  // 4. Si ya cargó todo, mostramos la página normal
  return (
    <div className={modoCatalogo ? 'movies-page' : 'cartelera-page'}>
      {!modoCatalogo && <section className="hero">
        <div className="hero__content">
          <h1 className="hero__brand">
             <span>Film Zone</span>
          </h1>
          <p className="hero__headline">
            <span>Elegí tu película.</span>
            <span>Encontrá tu función.</span>
            <span>Viví el cine.</span>
          </p>
        </div>

        <div className="hero__gallery">
          {peliculasDestacadas.length > 0 ? (
            <GaleriaAcordeon
              elementos={peliculasDestacadas}
              indicePredeterminado={Math.min(2, peliculasDestacadas.length - 1)}
              proporcionExpansion={0.52}
              activador="hover"
            />
          ) : (
            <div className="hero__empty-gallery">No hay películas disponibles para esta fecha.</div>
          )}
        </div>

        <div className="hero__glow" aria-hidden="true" />
      </section>}

      <section className="catalog-panel">
        {!modoCatalogo && <SelectorFechas fechaSeleccionada={fechaSeleccionada} alCambiar={establecerFechaSeleccionada} />}

        <div className="catalog-toolbar">
          <FiltrosCatalogo
            categorias={categorias} categoriaId={categoriaId} alCambiarCategoria={establecerCategoriaId}
            formato={formato} alCambiarFormato={establecerFormato} idioma={idioma} alCambiarIdioma={establecerIdioma}
          />

          <div className="catalog-heading">
            <div>
              <p className="eyebrow">{modoCatalogo ? 'Catálogo completo' : 'En pantalla'}</p>
              {modoCatalogo ? <h1>Películas</h1> : <h2>Sesiones para {fechaSeleccionada === valorHoy() ? 'hoy' : fechaSeleccionada}</h2>}
            </div>
            <span className="count-pill">{peliculasConFunciones.length} películas</span>
          </div>
        </div>

        {!modoCatalogo && <p className="catalog-note">
          Seleccioná un horario para elegir tus butacas.
          <br />
          El precio varía según la función y el formato.
        </p>}

        {error && <div className="info-box info-box--error">{error}</div>}
        {!error && peliculasConFunciones.length === 0 && (
          <div className="info-box">{modoCatalogo ? 'No hay películas para los filtros seleccionados.' : 'No hay funciones para los filtros seleccionados.'}</div>
        )}

        <div className="movie-grid">
          {peliculasConFunciones.map(({ pelicula, funcionesRecibidas }) => (
            <TarjetaPelicula
              key={pelicula.id}
              pelicula={pelicula}
              funcionesRecibidas={funcionesRecibidas}
              mostrarFechas={modoCatalogo}
              alSeleccionarFuncion={(funcionItem) => seleccionarFuncion(pelicula, funcionItem)}
            />
          ))}
        </div>
      </section>

      <PanelAccesoCompra
        abierto={idPeliculaPendiente !== null}
        alCerrar={() => establecerIdPeliculaPendiente(null)}
        alCompletar={() => {
          const peliculaId = idPeliculaPendiente
          establecerIdPeliculaPendiente(null)
          navegar(`/compra/${peliculaId}/butacas`)
        }}
      />

      {reemplazoPendiente && (
        <DialogoConfirmacion
          titulo="Ya tenés una compra en curso"
          mensaje="Si elegís esta función se cancelará la compra actual y se liberarán sus butacas."
          etiquetaConfirmar="Descartar y continuar"
          etiquetaCancelar="Conservar compra"
          peligro
          cargando={reemplazandoCompra}
          alConfirmar={reemplazarCompraActiva}
          alCancelar={() => establecerReemplazoPendiente(null)}
        />
      )}
    </div>
  )
}
