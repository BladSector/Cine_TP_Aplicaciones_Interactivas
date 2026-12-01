import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import DialogoConfirmacion from '../components/common/DialogoConfirmacion'
import PanelAccesoCompra from '../components/cuenta/PanelAccesoCompra'
import { useSesion } from '../context/ContextoSesion'
import { useCatalogo } from '../context/ContextoCatalogo'
import { useCompra } from '../context/ContextoCompra'
import {
  formatearFormatoFuncion,
  formatearIdioma,
  formatearDiaFuncion,
  funcionComenzada,
  formatearImporte,
  horaCorta,
} from '../utils/formato'

export default function PaginaPelicula() {
  const { id } = useParams()
  const ubicacion = useLocation()
  const navegar = useNavigate()
  const peliculaId = Number(id)
  const { peliculas, funciones, cargando } = useCatalogo()
  const { espectador, esEspectador } = useSesion()
  const {
    borrador,
    iniciarCompraPelicula,
    tieneCompraActiva,
    rutaContinuacion,
    cancelarCompraActiva,
  } = useCompra()
  const [idFuncionSeleccionada, establecerIdFuncionSeleccionada] = useState(null)
  const [accesoAbierto, establecerAccesoAbierto] = useState(Boolean(ubicacion.state?.openPurchaseAuth))
  const [mostrarConfirmacionReemplazo, establecerMostrarConfirmacionReemplazo] = useState(false)
  const [reemplazandoCompra, establecerReemplazandoCompra] = useState(false)

  const pelicula = peliculas.find((elementoItem) => elementoItem.id === peliculaId)
  const funcionesDisponibles = useMemo(
    () =>
      funciones
        .filter(
          (funcionItem) =>
            funcionItem.peliculaId === peliculaId &&
            !funcionComenzada(funcionItem),
        )
        .sort((a, b) => String(a.fecha).localeCompare(String(b.fecha))
          || String(a.horario).localeCompare(String(b.horario))),
    [funciones, peliculaId],
  )

  const funcionesPorDia = funcionesDisponibles.reduce((dias, funcionItem) => {
    if (!dias[funcionItem.fecha]) dias[funcionItem.fecha] = []
    dias[funcionItem.fecha].push(funcionItem)
    return dias
  }, {})

  const seleccionado = funcionesDisponibles.find((funcionItem) => funcionItem.id === idFuncionSeleccionada)
    || funcionesDisponibles.find((funcionItem) => funcionItem.fecha === ubicacion.state?.selectedDate)
    || funcionesDisponibles[0]

  useEffect(() => {
    establecerIdFuncionSeleccionada(null)
  }, [peliculaId, ubicacion.state?.selectedDate])

  function iniciarCompraSeleccionada() {
    if (!seleccionado) return
    iniciarCompraPelicula(peliculaId, seleccionado.id)
    if (!esEspectador || !espectador.emailVerificado) {
      establecerAccesoAbierto(true)
      return
    }
    navegar(`/compra/${peliculaId}/butacas`)
  }

  function continuarAButacas() {
    if (!seleccionado) return
    if (tieneCompraActiva && borrador.functionId === seleccionado.id) {
      navegar(rutaContinuacion)
      return
    }
    if (tieneCompraActiva) {
      establecerMostrarConfirmacionReemplazo(true)
      return
    }
    iniciarCompraSeleccionada()
  }

  async function reemplazarCompraActiva() {
    establecerReemplazandoCompra(true)
    try {
      await cancelarCompraActiva()
      establecerMostrarConfirmacionReemplazo(false)
      iniciarCompraSeleccionada()
    } finally {
      establecerReemplazandoCompra(false)
    }
  }

  if (cargando) return <div className="page-loading">Cargando película…</div>
  if (!pelicula) return <div className="info-box">Película no encontrada.</div>

  return (
    <div className="movie-detail">
      <Link to="/" className="back-link" aria-label="Volver a cartelera" title="Volver a cartelera">
        <ArrowLeft size={24} aria-hidden="true" />
      </Link>

      {ubicacion.state?.expiredFunction && (
        <div className="info-box info-box--error">
          La función seleccionada ya comenzó. Elegí otro horario disponible.
        </div>
      )}

      <div className="movie-detail__layout">
        <div className="movie-detail__poster">
          {pelicula.portadaUrl ? (
            <img src={pelicula.portadaUrl} alt={pelicula.titulo} />
          ) : (
            <div className="movie-card__placeholder">
              <span>{pelicula.titulo}</span>
            </div>
          )}
        </div>

        <div className="movie-detail__content">
          <header className="movie-detail__summary">
            <p className="eyebrow">Ahora en pantalla</p>
            <h1>{pelicula.titulo}</h1>
            <p className="movie-detail__meta">
              {pelicula.duracion} min · {pelicula.categoriaNombre}
            </p>
            <p className="movie-detail__description">{pelicula.descripcion}</p>
          </header>

          <section className="movie-detail__booking" aria-labelledby="function-title">
            <h2 id="function-title">Elegí tu función</h2>
            {funcionesDisponibles.length === 0 ? (
              <div className="info-box">No hay próximas funciones programadas para esta película.</div>
            ) : (
              Object.entries(funcionesPorDia).map(([fecha, funcionesDelDia]) => (
              <section key={fecha} className="movie-detail__day" aria-label={formatearDiaFuncion(fecha)}>
                <h3>{formatearDiaFuncion(fecha)}</h3>
              <div className="function-picker">
                {funcionesDelDia.map((funcionItem) => (
                  <button
                    key={funcionItem.id}
                    type="button"
                    className={`function-option ${seleccionado?.id === funcionItem.id ? 'is-selected' : ''}`}
                    aria-pressed={seleccionado?.id === funcionItem.id}
                    onClick={() => establecerIdFuncionSeleccionada(funcionItem.id)}
                  >
                    <strong className="function-option__time">{horaCorta(funcionItem.horario)}</strong>
                    <span className="function-option__format">
                      {formatearFormatoFuncion(funcionItem.formato)} · {formatearIdioma(funcionItem.idioma)}
                    </span>
                    <span className="function-option__room">{funcionItem.salaNombre}</span>
                    <span className="function-option__price">${formatearImporte(funcionItem.precioEntrada)}</span>
                    {seleccionado?.id === funcionItem.id && <em>Elegida</em>}
                  </button>
                ))}
              </div>
              </section>
              ))
            )}

            {seleccionado && (
              <div className="movie-detail__cta">
                <button type="button" className="primary-button" onClick={continuarAButacas}>
                  Elegir asientos
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      <PanelAccesoCompra
        abierto={accesoAbierto}
        alCerrar={() => establecerAccesoAbierto(false)}
        alCompletar={() => {
          establecerAccesoAbierto(false)
          navegar(`/compra/${peliculaId}/butacas`)
        }}
      />

      {mostrarConfirmacionReemplazo && (
        <DialogoConfirmacion
          titulo="Ya tenés una compra en curso"
          mensaje="Si elegís esta función se cancelará la compra actual y se liberarán sus butacas."
          etiquetaConfirmar="Descartar y continuar"
          etiquetaCancelar="Conservar compra"
          peligro
          cargando={reemplazandoCompra}
          alConfirmar={reemplazarCompraActiva}
          alCancelar={() => establecerMostrarConfirmacionReemplazo(false)}
        />
      )}
    </div>
  )
}
