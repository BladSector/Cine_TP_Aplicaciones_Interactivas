import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import ResumenPedido from '../../components/compra/ResumenPedido'
import PasosCompra from '../../components/compra/PasosCompra'
import MapaButacas from '../../components/compra/MapaButacas'
import TemporizadorReservaButacas from '../../components/compra/TemporizadorReservaButacas'
import BarraPagoMovil from '../../components/compra/BarraPagoMovil'
import IndicadorCarga from '../../components/common/IndicadorCarga'
import { useSesion } from '../../context/ContextoSesion'
import { useCatalogo } from '../../context/ContextoCatalogo'
import { useCompra } from '../../context/ContextoCompra'
import { api, mensajeError } from '../../api/cliente'
import { formatearFormatoFuncion, formatearIdioma, funcionComenzada, formatearImporte, etiquetaButaca, horaCorta } from '../../utils/formato'

export default function PaginaButacasCompra() {
  const { movieId: peliculaId } = useParams()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const { esEspectador } = useSesion()
  const { peliculas, funciones, butacas, productos, recargar, cargando: cargandoCatalogo } = useCatalogo()
  const {
    borrador,
    alternarButaca,
    errorReserva: errorTemporizador,
    segundosRestantes,
  } = useCompra()
  const [reservas, establecerReservas] = useState([])
  const [idsButacasOcupadas, establecerIdsButacasOcupadas] = useState([])
  const [disponibilidadLista, establecerDisponibilidadLista] = useState(false)
  const referenciaSeleccion = useRef(null)
  const referenciaSolicitudDisponibilidad = useRef(0)
  const [idsButacasPendientes, establecerIdsButacasPendientes] = useState([])
  const [errorReserva, establecerErrorReserva] = useState('')

  useEffect(() => {
    if (esEspectador) recargar()
  }, [esEspectador, recargar])

  const pelicula = peliculas.find((elementoItem) => elementoItem.id === Number(peliculaId))
  const funcion = funciones.find((elementoItem) => elementoItem.id === borrador.functionId)

  useEffect(() => {
    const seleccion = { functionId: funcion?.id }
    referenciaSeleccion.current = seleccion
    establecerReservas([])
    establecerIdsButacasOcupadas([])
    establecerDisponibilidadLista(false)
    establecerIdsButacasPendientes([])
    return () => {
      referenciaSeleccion.current = null
    }
  }, [funcion?.id, peliculaId])

  const cargarReservas = useCallback(async () => {
    if (!esEspectador || !funcion?.id) return
    const seleccion = referenciaSeleccion.current
    const idSolicitud = ++referenciaSolicitudDisponibilidad.current
    try {
      const [datos, ocupadas] = await Promise.all([
        api.obtenerReservasButacas(funcion.id),
        api.obtenerButacasOcupadas(funcion.id),
      ])
      if (referenciaSeleccion.current !== seleccion || referenciaSolicitudDisponibilidad.current !== idSolicitud) return
      if (!Array.isArray(datos) || !Array.isArray(ocupadas)) {
        throw new Error('No se pudo obtener la disponibilidad de las butacas.')
      }
      establecerReservas(datos)
      establecerIdsButacasOcupadas(ocupadas)
      establecerDisponibilidadLista(true)
    } catch (error) {
      if (referenciaSeleccion.current === seleccion && referenciaSolicitudDisponibilidad.current === idSolicitud) {
        establecerErrorReserva(mensajeError(error))
      }
    }
  }, [esEspectador, funcion?.id])

  useEffect(() => {
    cargarReservas()
    const temporizador = window.setInterval(cargarReservas, 5_000)
    return () => window.clearInterval(temporizador)
  }, [cargarReservas])

  if (!esEspectador) return <Navigate to={`/compra/${peliculaId}/acceso`} replace />
  if (cargandoCatalogo && (!funcion || !pelicula)) return <IndicadorCarga />
  if (!funcion || !pelicula) return <Navigate to={`/pelicula/${peliculaId}`} replace />
  if (funcionComenzada(funcion)) {
    return <Navigate to={`/pelicula/${peliculaId}`} replace state={{ expiredFunction: true }} />
  }

  const butacasSala = butacas
    .filter((butacaItem) => butacaItem.salaId === funcion.salaId)
    .sort((a, b) =>
      `${a.fila}${a.numero}`.localeCompare(`${b.fila}${b.numero}`, 'es', { numeric: true }),
    )

  function estaNoDisponible(butaca) {
    if (!disponibilidadLista) return true
    if (butaca.estado !== 'DISPONIBLE') return true
    if (reservas.some((reserva) => reserva.butacaId === butaca.id && !reserva.propia)) {
      return true
    }
    return idsButacasOcupadas.includes(butaca.id)
  }

  async function alternarButacaSeleccionada(butaca) {
    const seleccion = referenciaSeleccion.current
    if (!seleccion || seleccion.functionId !== funcion.id) return
    const seleccionado = borrador.selectedSeats.some((butacaItem) => butacaItem.id === butaca.id)
    establecerIdsButacasPendientes((ids) => [...ids, butaca.id])
    establecerErrorReserva('')
    try {
      if (seleccionado) {
        await api.liberarReservaButaca(funcion.id, butaca.id)
        if (referenciaSeleccion.current !== seleccion) return
        establecerReservas((actual) => actual.filter((elementoItem) => elementoItem.butacaId !== butaca.id))
      } else {
        const reserva = await api.reservarButaca(funcion.id, butaca.id)
        if (referenciaSeleccion.current !== seleccion) return
        if (!reserva || typeof reserva !== 'object') {
          throw new Error('No se pudo reservar la butaca seleccionada.')
        }
        establecerReservas((actual) => [
          ...actual.filter((elementoItem) => elementoItem.butacaId !== butaca.id),
          reserva,
        ])
      }
      alternarButaca(butaca)
    } catch (error) {
      if (referenciaSeleccion.current !== seleccion) return
      establecerErrorReserva(mensajeError(error))
      await cargarReservas()
    } finally {
      if (referenciaSeleccion.current === seleccion) {
        establecerIdsButacasPendientes((ids) => ids.filter((id) => id !== butaca.id))
      }
    }
  }

  const totalEntradas = borrador.selectedSeats.length * funcion.precioEntrada
  const totalCandy = Object.entries(borrador.consumos).reduce((suma, [id, cantidadSeleccionada]) => {
    const producto = productos.find((elementoItem) => elementoItem.id === Number(id))
    return suma + (producto ? producto.precio * cantidadSeleccionada : 0)
  }, 0)

  return (
    <div className="purchase-page purchase-page--seats">
      <PasosCompra actual="butacas" />

      <div className="purchase-grid purchase-grid--wide">
        <section className="purchase-panel">
          <p className="eyebrow">Tu función está confirmada</p>
          <h1>Elige tu lugar en la historia</h1>
          <p>
            Selecciona tus butacas en el mapa. Cada entrada cuesta ${formatearImporte(funcion.precioEntrada)}.
          </p>
          <p className="muted">
            {horaCorta(funcion.horario)} · {formatearFormatoFuncion(funcion.formato)} ·{' '}
            {formatearIdioma(funcion.idioma)} · {funcion.salaNombre}
          </p>
          {ubicacion.state?.reservationExpired && (
            <div className="info-box info-box--error">
              Finalizó el tiempo de reserva. Volvé a seleccionar tus butacas.
            </div>
          )}

          {borrador.selectedSeats.length > 0 ? (
            <TemporizadorReservaButacas segundosRestantes={segundosRestantes} />
          ) : (
            <p className="reservation-note">
              Al seleccionar la primera butaca, comenzará una reserva de 10 minutos.
            </p>
          )}

          <MapaButacas
            butacasRecibidas={butacasSala}
            butacasSeleccionadas={borrador.selectedSeats}
            estaNoDisponible={estaNoDisponible}
            estaPendiente={(butacaItem) => idsButacasPendientes.includes(butacaItem.id)}
            alAlternar={alternarButacaSeleccionada}
          />
          {(errorReserva || errorTemporizador) && (
            <div className="info-box info-box--error">{errorReserva || errorTemporizador}</div>
          )}

          {borrador.selectedSeats.length > 0 && (
            <p className="selection-note">
              {borrador.selectedSeats.length} butaca
              {borrador.selectedSeats.length > 1 ? 's' : ''} seleccionada
              {borrador.selectedSeats.length > 1 ? 's' : ''} ·{' '}
              {borrador.selectedSeats.map(etiquetaButaca).join(', ')}
            </p>
          )}
        </section>

        <ResumenPedido
          pelicula={pelicula}
          funcion={funcion}
          butacasRecibidas={borrador.selectedSeats}
          productosRecibidos={productos}
          consumos={borrador.consumos}
          totalEntradas={totalEntradas}
          totalCandy={totalCandy}
          total={totalEntradas + totalCandy}
          pie={
            <div className="summary-actions">
              <button
                type="button"
                className="primary-button"
                disabled={borrador.selectedSeats.length === 0}
                onClick={() => navegar(`/compra/${peliculaId}/candy`)}
              >
                Continuar
              </button>
            </div>
          }
        />
      </div>

      <BarraPagoMovil
        etiqueta={`${borrador.selectedSeats.length} butaca${borrador.selectedSeats.length === 1 ? '' : 's'}`}
        total={totalEntradas + totalCandy}
        deshabilitado={borrador.selectedSeats.length === 0}
        alContinuar={() => navegar(`/compra/${peliculaId}/candy`)}
        detalles={(
          <ResumenPedido
            pelicula={pelicula}
            funcion={funcion}
            butacasRecibidas={borrador.selectedSeats}
            productosRecibidos={productos}
            consumos={borrador.consumos}
            totalEntradas={totalEntradas}
            totalCandy={totalCandy}
            total={totalEntradas + totalCandy}
          />
        )}
      />
    </div>
  )
}
