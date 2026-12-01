import { useEffect } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import CatalogoCandy from '../../components/compra/CatalogoCandy'
import BarraPagoMovil from '../../components/compra/BarraPagoMovil'
import ResumenPedido from '../../components/compra/ResumenPedido'
import PasosCompra from '../../components/compra/PasosCompra'
import TemporizadorReservaButacas from '../../components/compra/TemporizadorReservaButacas'
import IndicadorCarga from '../../components/common/IndicadorCarga'
import { useSesion } from '../../context/ContextoSesion'
import { useCatalogo } from '../../context/ContextoCatalogo'
import { useCompra } from '../../context/ContextoCompra'

export default function PaginaCandyCompra() {
  const { movieId: peliculaId } = useParams()
  const navegar = useNavigate()
  const { esEspectador } = useSesion()
  const { peliculas, funciones, productos, cargando: cargandoCatalogo } = useCatalogo()
  const {
    borrador,
    actualizarConsumo,
    limpiarConsumos,
    marcarCandyVisitado,
    errorReserva,
    segundosRestantes,
  } = useCompra()

  useEffect(() => {
    marcarCandyVisitado()
  }, [marcarCandyVisitado])

  const pelicula = peliculas.find((elementoItem) => elementoItem.id === Number(peliculaId))
  const funcion = funciones.find((elementoItem) => elementoItem.id === borrador.functionId)
  if (!esEspectador) return <Navigate to={`/compra/${peliculaId}/acceso`} replace />
  if (cargandoCatalogo && (!funcion || !pelicula)) return <IndicadorCarga />
  if (!funcion || !pelicula || borrador.selectedSeats.length === 0) {
    return <Navigate to={`/compra/${peliculaId}/butacas`} replace />
  }

  const totalEntradas = borrador.selectedSeats.length * funcion.precioEntrada
  const totalCandy = Object.entries(borrador.consumos).reduce((suma, [id, cantidadSeleccionada]) => {
    const producto = productos.find((elementoItem) => elementoItem.id === Number(id))
    return suma + (producto ? producto.precio * cantidadSeleccionada : 0)
  }, 0)
  const elementosSeleccionados = Object.values(borrador.consumos).reduce(
    (total, cantidadSeleccionada) => total + Number(cantidadSeleccionada),
    0,
  )

  function continuarAlPago() {
    navegar(`/compra/${peliculaId}/pago`)
  }

  return (
    <div className="purchase-page purchase-page--candy">
      <PasosCompra actual="candy" />

      <div className="purchase-grid purchase-grid--wide">
        <section className="purchase-panel">
          <p className="eyebrow">Un extra para tu película · opcional</p>
          <h1>El cine sabe mejor así</h1>
          <p>Agregá tus favoritos o continuá al pago solo con tus entradas.</p>
          <TemporizadorReservaButacas segundosRestantes={segundosRestantes} />
          {errorReserva && (
            <div className="info-box info-box--error">{errorReserva}</div>
          )}

          <CatalogoCandy
            productosRecibidos={productos}
            consumos={borrador.consumos}
            alCambiar={actualizarConsumo}
          />
        </section>

        <ResumenPedido
          pelicula={pelicula}
          funcion={funcion}
          butacasRecibidas={borrador.selectedSeats}
          productosRecibidos={productos}
          consumos={borrador.consumos}
          alLimpiarCandy={limpiarConsumos}
          rutaEditarButacas={`/compra/${peliculaId}/butacas`}
          totalEntradas={totalEntradas}
          totalCandy={totalCandy}
          total={totalEntradas + totalCandy}
          pie={(
            <div className="summary-actions">
              <button type="button" className="primary-button" onClick={continuarAlPago}>
                Continuar al pago
              </button>
            </div>
          )}
        />
      </div>

      <BarraPagoMovil
        etiqueta={`${borrador.selectedSeats.length} entrada${borrador.selectedSeats.length === 1 ? '' : 's'}${elementosSeleccionados > 0 ? ` · ${elementosSeleccionados} producto${elementosSeleccionados === 1 ? '' : 's'}` : ''}`}
        total={totalEntradas + totalCandy}
        alContinuar={continuarAlPago}
        detalles={(
          <ResumenPedido
            pelicula={pelicula}
            funcion={funcion}
            butacasRecibidas={borrador.selectedSeats}
            productosRecibidos={productos}
            consumos={borrador.consumos}
            alLimpiarCandy={limpiarConsumos}
            rutaEditarButacas={`/compra/${peliculaId}/butacas`}
            totalEntradas={totalEntradas}
            totalCandy={totalCandy}
            total={totalEntradas + totalCandy}
          />
        )}
      />
    </div>
  )
}
