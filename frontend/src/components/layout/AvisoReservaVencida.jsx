import { ShoppingCart, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useCompra } from '../../context/ContextoCompra'

export default function AvisoReservaVencida() {
  const ubicacion = useLocation()
  const {
    tieneCompraActiva,
    avisoReservaVencida,
    cerrarAvisoReservaVencida,
  } = useCompra()
  const referenciaRutaAnterior = useRef(ubicacion.pathname)
  const [mostrarAvisoReanudar, establecerMostrarAvisoReanudar] = useState(false)

  useEffect(() => {
    const anteriorEraFlujoCompra = referenciaRutaAnterior.current.startsWith('/compra/')
    const esFlujoCompra = ubicacion.pathname.startsWith('/compra/')

    if (!tieneCompraActiva) establecerMostrarAvisoReanudar(false)

    if (anteriorEraFlujoCompra && !esFlujoCompra && tieneCompraActiva) {
      establecerMostrarAvisoReanudar(true)
      referenciaRutaAnterior.current = ubicacion.pathname
      const temporizador = window.setTimeout(() => establecerMostrarAvisoReanudar(false), 6_000)
      return () => window.clearTimeout(temporizador)
    }

    referenciaRutaAnterior.current = ubicacion.pathname
    return undefined
  }, [tieneCompraActiva, ubicacion.pathname])

  return (
    <>
      {mostrarAvisoReanudar && (
        <div className="cart-resume-toast" role="status">
          <ShoppingCart size={20} aria-hidden="true" />
          <div>
            <strong>Tu compra sigue en curso</strong>
            <span>Podés retomarla desde el carrito antes de que venza la reserva.</span>
          </div>
          <button
            type="button"
            className="reservation-expired-toast__close"
            aria-label="Cerrar aviso"
            onClick={() => establecerMostrarAvisoReanudar(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      {avisoReservaVencida && (
        <div className="reservation-expired-toast" role="status">
          <div>
            <strong>La reserva venció</strong>
            <span>Las butacas sin pagar volvieron a estar disponibles. Si enviaste un pago, comprobá su resultado antes de repetirlo.</span>
          </div>
          <button
            type="button"
            className="reservation-expired-toast__close"
            aria-label="Cerrar aviso"
            onClick={cerrarAvisoReservaVencida}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  )
}
