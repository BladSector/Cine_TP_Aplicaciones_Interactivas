import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CatalogoCandy from '../components/compra/CatalogoCandy'
import BarraPagoMovil from '../components/compra/BarraPagoMovil'
import ResumenPedido from '../components/compra/ResumenPedido'
import PanelAccesoCompra from '../components/cuenta/PanelAccesoCompra'
import { useSesion } from '../context/ContextoSesion'
import { useCatalogo } from '../context/ContextoCatalogo'
import { useCompra } from '../context/ContextoCompra'

export default function PaginaCandy() {
  const navegar = useNavigate()
  const { espectador, esEspectador } = useSesion()
  const { productos, cargando, error } = useCatalogo()
  const {
    borrador,
    iniciarCompraCandy,
    tieneCompraActiva,
    actualizarConsumo,
    limpiarConsumos,
    marcarCandyVisitado,
  } = useCompra()
  const [accesoAbierto, establecerAccesoAbierto] = useState(false)
  const [errorSeleccion, establecerErrorSeleccion] = useState('')

  useEffect(() => {
    if (borrador.purchaseType !== 'candy' && !tieneCompraActiva) {
      iniciarCompraCandy()
    }
  }, [borrador.purchaseType, tieneCompraActiva, iniciarCompraCandy])

  const elementosSeleccionados = Object.values(borrador.consumos).reduce(
    (total, cantidadSeleccionada) => total + Number(cantidadSeleccionada),
    0,
  )
  const total = Object.entries(borrador.consumos).reduce((suma, [id, cantidadSeleccionada]) => {
    const producto = productos.find((elementoItem) => elementoItem.id === Number(id))
    return suma + (producto ? producto.precio * cantidadSeleccionada : 0)
  }, 0)

  function continuarAlPago() {
    if (elementosSeleccionados === 0) {
      establecerErrorSeleccion('Seleccioná al menos un producto para continuar.')
      return
    }
    establecerErrorSeleccion('')
    if (!esEspectador || !espectador.emailVerificado) {
      establecerAccesoAbierto(true)
      return
    }
    if (tieneCompraActiva) {
      marcarCandyVisitado()
      navegar(`/compra/${borrador.movieId}/pago`)
    } else {
      navegar('/candy/pago')
    }
  }

  return (
    <div className="purchase-page candy-page">
      <header className="candy-page__heading">
        <p className="eyebrow">candy Film Zone</p>
        <h1>Tu película favorita también se disfruta en casa</h1>
        <p>Elegí tus productos, pagá en línea y presentá el QR para retirarlos en el cine.</p>
      </header>

      <div className="purchase-grid purchase-grid--wide">
        <section className="purchase-panel">
          {tieneCompraActiva && (
            <div className="info-box">
              Los productos que elijas se agregarán a tu compra de entradas en curso.
            </div>
          )}
          {cargando && <div className="info-box">Cargando productos…</div>}
          {error && <div className="info-box info-box--error">{error}</div>}
          {!cargando && !error && (
            <CatalogoCandy
              productosRecibidos={productos}
              consumos={borrador.consumos}
              alCambiar={(productoId, cantidadSeleccionada) => {
                establecerErrorSeleccion('')
                actualizarConsumo(productoId, cantidadSeleccionada)
              }}
            />
          )}
          {errorSeleccion && <div className="info-box info-box--error">{errorSeleccion}</div>}
        </section>

        <ResumenPedido
          soloCandy
          productosRecibidos={productos}
          consumos={borrador.consumos}
          alLimpiarCandy={limpiarConsumos}
          totalEntradas={0}
          totalCandy={total}
          total={total}
          pie={(
            <div className="summary-actions">
              <button
                type="button"
                className="primary-button"
                disabled={elementosSeleccionados === 0}
                onClick={continuarAlPago}
              >
                Continuar al pago
              </button>
            </div>
          )}
        />
      </div>

      <BarraPagoMovil
        etiqueta={`${elementosSeleccionados} producto${elementosSeleccionados === 1 ? '' : 's'}`}
        total={total}
        deshabilitado={elementosSeleccionados === 0}
        alContinuar={continuarAlPago}
        detalles={(
          <ResumenPedido
            soloCandy
            productosRecibidos={productos}
            consumos={borrador.consumos}
            alLimpiarCandy={limpiarConsumos}
            totalEntradas={0}
            totalCandy={total}
            total={total}
          />
        )}
      />

      <PanelAccesoCompra
        abierto={accesoAbierto}
        descripcionCompra="Necesitás una cuenta para comprar productos del candy."
        alCerrar={() => establecerAccesoAbierto(false)}
        alCompletar={() => {
          establecerAccesoAbierto(false)
          if (tieneCompraActiva) {
            marcarCandyVisitado()
            navegar(`/compra/${borrador.movieId}/pago`)
          } else {
            navegar('/candy/pago')
          }
        }}
      />
    </div>
  )
}
