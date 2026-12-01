import { Clock3, ShoppingCart } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useCatalogo } from '../../context/ContextoCatalogo'
import { useCompra } from '../../context/ContextoCompra'
import { formatearImporte, etiquetaButaca, horaCorta } from '../../utils/formato'
import DialogoConfirmacion from '../common/DialogoConfirmacion'

function formatearFechaFuncion(valor) {
  if (!valor) return ''
  return new Date(`${valor}T00:00:00`).toLocaleDateString('es-AR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })
}

function etiquetaTemporizador(segundos) {
  if (segundos === null || segundos === undefined) return '--:--'
  const minutos = Math.floor(segundos / 60)
  return `${minutos}:${String(segundos % 60).padStart(2, '0')}`
}

export default function CarritoActivo() {
  const { peliculas, funciones, productos } = useCatalogo()
  const {
    borrador,
    tieneCompraActiva,
    tieneCarritoCandy,
    cantidadElementosCarrito,
    rutaContinuacion,
    cancelarCompraActiva,
    errorReserva,
    segundosRestantes,
  } = useCompra()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const referenciaCarrito = useRef(null)
  const [abierto, establecerAbierto] = useState(false)
  const [mostrarConfirmacionCancelacion, establecerMostrarConfirmacionCancelacion] = useState(false)
  const [cancelando, establecerCancelando] = useState(false)

  const pelicula = peliculas.find((elementoItem) => elementoItem.id === borrador.movieId)
  const funcion = funciones.find((elementoItem) => elementoItem.id === borrador.functionId)
  const consumosSeleccionados = Object.entries(borrador.consumos)
    .map(([productoId, cantidadSeleccionada]) => ({
      producto: productos.find((elementoItem) => elementoItem.id === Number(productoId)),
      cantidadSeleccionada: Number(cantidadSeleccionada),
    }))
    .filter((elementoItem) => elementoItem.producto && elementoItem.cantidadSeleccionada > 0)

  const totalComprobantes = funcion
    ? borrador.selectedSeats.length * Number(funcion.precioEntrada || 0)
    : 0
  const totalCandy = consumosSeleccionados.reduce(
    (total, elementoItem) => total + Number(elementoItem.producto.precio || 0) * elementoItem.cantidadSeleccionada,
    0,
  )
  const tieneCarrito = tieneCompraActiva || tieneCarritoCandy
  const enFlujoCompra = ubicacion.pathname.startsWith('/compra/')
  const visible = tieneCarrito && !enFlujoCompra && ubicacion.pathname !== '/candy/pago'

  useEffect(() => {
    function cerrarConClicExterno(evento) {
      if (referenciaCarrito.current && !referenciaCarrito.current.contains(evento.target)) establecerAbierto(false)
    }
    document.addEventListener('mousedown', cerrarConClicExterno)
    return () => document.removeEventListener('mousedown', cerrarConClicExterno)
  }, [])

  useEffect(() => {
    if (enFlujoCompra) establecerAbierto(false)
  }, [enFlujoCompra])

  async function cancelarCompra() {
    establecerCancelando(true)
    try {
      await cancelarCompraActiva()
      establecerMostrarConfirmacionCancelacion(false)
      establecerAbierto(false)
    } finally {
      establecerCancelando(false)
    }
  }

  function continuarCompra() {
    if (!rutaContinuacion) return
    establecerAbierto(false)
    navegar(rutaContinuacion)
  }

  if (!visible) return null

  return (
    <>
      <div className="header-cart" ref={referenciaCarrito}>
        <button
          type="button"
          className={`header-cart__toggle ${abierto ? 'is-active' : ''}`}
          aria-label={`Compra en curso, ${cantidadElementosCarrito} productos`}
          title="Continuar compra"
          onClick={() => establecerAbierto((actual) => !actual)}
        >
          <ShoppingCart size={20} aria-hidden="true" />
          <span className="header-cart__badge">{cantidadElementosCarrito}</span>
        </button>

        {abierto && (
          <div className="header-cart__panel">
            <div className="header-cart__heading">
              <div>
                <span>Compra en curso</span>
                <strong>{tieneCompraActiva ? pelicula?.titulo || 'Tu película' : 'Candy'}</strong>
              </div>
              {tieneCompraActiva && (
                <span className={`header-cart__timer ${segundosRestantes !== null && segundosRestantes <= 120 ? 'is-warning' : ''}`}>
                  <Clock3 size={16} aria-hidden="true" />
                  {etiquetaTemporizador(segundosRestantes)}
                </span>
              )}
            </div>

            {funcion && (
              <div className="header-cart__function">
                <span>{formatearFechaFuncion(funcion.fecha)} · {horaCorta(funcion.horario)}</span>
                <strong>
                  {funcion.salaNombre} · Butacas {borrador.selectedSeats.map(etiquetaButaca).join(', ')}
                </strong>
              </div>
            )}

            {tieneCompraActiva && (
              <div className="header-cart__line">
                <span>
                  {borrador.selectedSeats.length} entrada{borrador.selectedSeats.length === 1 ? '' : 's'}
                </span>
                <strong>${formatearImporte(totalComprobantes)}</strong>
              </div>
            )}

            {consumosSeleccionados.map(({ producto, cantidadSeleccionada }) => (
              <div key={producto.id} className="header-cart__line">
                <span>{cantidadSeleccionada} × {producto.nombre}</span>
                <strong>${formatearImporte(producto.precio * cantidadSeleccionada)}</strong>
              </div>
            ))}

            {errorReserva && <p className="header-cart__error">{errorReserva}</p>}

            <div className="header-cart__total">
              <span>Subtotal estimado</span>
              <strong>${formatearImporte(totalComprobantes + totalCandy)}</strong>
            </div>

            <div className="header-cart__actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => establecerMostrarConfirmacionCancelacion(true)}
              >
                Cancelar compra
              </button>
              <button type="button" className="primary-button" onClick={continuarCompra}>
                Continuar
              </button>
            </div>
          </div>
        )}
      </div>

      {mostrarConfirmacionCancelacion && (
        <DialogoConfirmacion
          titulo="Cancelar compra"
          mensaje="Se vaciará el carrito y las butacas seleccionadas volverán a quedar disponibles."
          etiquetaConfirmar="Cancelar compra"
          etiquetaCancelar="Conservar compra"
          peligro
          cargando={cancelando}
          alConfirmar={cancelarCompra}
          alCancelar={() => establecerMostrarConfirmacionCancelacion(false)}
        />
      )}
    </>
  )
}
