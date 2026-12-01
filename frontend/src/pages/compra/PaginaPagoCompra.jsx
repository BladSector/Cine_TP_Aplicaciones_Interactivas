import { Link, Navigate, useParams } from 'react-router-dom'
import ResumenPago from '../../components/compra/ResumenPago'
import PagoMembresia from '../../components/compra/PagoMembresia'
import SelectorMetodoPago from '../../components/compra/SelectorMetodoPago'
import PasosCompra from '../../components/compra/PasosCompra'
import CompraExitosa from '../../components/compra/CompraExitosa'
import PagoPorConfirmar from '../../components/compra/PagoPorConfirmar'
import TemporizadorReservaButacas from '../../components/compra/TemporizadorReservaButacas'
import IndicadorCarga from '../../components/common/IndicadorCarga'
import { usePago } from '../../hooks/usePago'
import { funcionComenzada, formatearImporte } from '../../utils/formato'

export default function PaginaPagoCompra({ soloCandy = false, soloMembresia = false }) {
  const { movieId: peliculaId } = useParams()
  const pago = usePago({ peliculaId, soloCandy, soloMembresia })
  const {
    espectador,
    esEspectador,
    borrador,
    pelicula,
    funcion,
    metodos,
    sinFuncion,
    cantidadItemsCandy,
    totalEntradas,
    totalCandy,
    total,
    aceptado,
    establecerAceptado,
    modoMetodo,
    establecerModoMetodo,
    idMetodoSeleccionado,
    establecerIdMetodoSeleccionado,
    guardarTarjetaNueva,
    establecerGuardarTarjetaNueva,
    tarjeta,
    establecerTarjeta,
    cargando,
    cargandoCatalogo,
    error,
    comprobante,
    suscripcionRecibida,
    errorReserva,
    segundosRestantes,
    pagar,
    intentoPendiente,
    comprobarPago,
    tipoCompraConfirmada,
    membresia,
    cargandoMembresias,
    planActual,
    cotizacion,
    cargandoCotizacion,
    esDiferenciaInmediata,
    esPrecioCompletoInmediato,
    esMejoraInmediata,
    esCambioProgramado,
  } = pago

  if (cargando && !comprobante && !suscripcionRecibida) return <IndicadorCarga />

  if (!esEspectador) {
    return (
      <Navigate
        to={soloMembresia ? '/club' : soloCandy ? '/candy' : `/compra/${peliculaId}/acceso`}
        replace
      />
    )
  }

  if (intentoPendiente && !comprobante && !suscripcionRecibida) {
    return <PagoPorConfirmar error={error} alComprobar={comprobarPago} membresia={intentoPendiente.tipo === 'membresia'} />
  }

  if (soloMembresia) {
    if (!suscripcionRecibida && (borrador.purchaseType !== 'membership' || !borrador.membershipId)) {
      return <Navigate to="/club" replace />
    }
    if (!suscripcionRecibida && !membresia) {
      if (cargandoMembresias) return <IndicadorCarga />
      return <Navigate to="/club" replace />
    }
    if (!suscripcionRecibida && cargandoCotizacion) return <IndicadorCarga />
  } else if (soloCandy) {
    if (!comprobante && (borrador.purchaseType !== 'candy' || cantidadItemsCandy === 0)) {
      return <Navigate to="/candy" replace />
    }
  } else {
    if (!comprobante && cargandoCatalogo && (!funcion || !pelicula)) return <IndicadorCarga />
    if (!comprobante && (!funcion || !pelicula || borrador.selectedSeats.length === 0)) {
      return <Navigate to={`/compra/${peliculaId}/butacas`} replace />
    }
    if (!comprobante && !borrador.candyVisitado) {
      return <Navigate to={`/compra/${peliculaId}/candy`} replace />
    }
  }

  if (comprobante || suscripcionRecibida) {
    return (
      <CompraExitosa
        comprobante={comprobante}
        suscripcionRecibida={suscripcionRecibida}
        espectador={espectador}
        pelicula={pelicula}
        membresia={membresia}
        soloCandy={tipoCompraConfirmada === 'candy'}
        esDiferenciaInmediata={esDiferenciaInmediata}
        esPrecioCompletoInmediato={esPrecioCompletoInmediato}
      />
    )
  }

  if (cargando) return <IndicadorCarga />

  return (
    <div className="purchase-page purchase-page--checkout">
      {sinFuncion && (
        <Link
          to={soloMembresia ? '/club' : '/candy'}
          className="order-summary__action-button checkout-back-button"
        >
          {soloMembresia ? 'Volver al club' : 'Volver al candy'}
        </Link>
      )}
      {!sinFuncion && <PasosCompra actual="pago" />}

      <div className="purchase-grid purchase-grid--wide">
        <section className="purchase-panel">
          {soloMembresia ? (
            <PagoMembresia
              membresia={membresia}
              cotizacion={cotizacion}
              planActual={planActual}
              esDiferenciaInmediata={esDiferenciaInmediata}
              esMejoraInmediata={esMejoraInmediata}
              esCambioProgramado={esCambioProgramado}
            />
          ) : (
            <>
              <p className="eyebrow">
                {soloCandy
                  ? 'Confirmá tu pedido'
                  : 'El último paso antes de la gran pantalla'}
              </p>
              <h1>{sinFuncion ? 'Completá el pago' : 'Todo listo para tu noche'}</h1>
              <p>
                {soloCandy
                  ? 'Elegí cómo pagar tus productos. Enviaremos el QR a tu correo.'
                  : 'Revisá tu pedido y completá el pago. Enviaremos las entradas a tu correo.'}
              </p>
            </>
          )}

          {!sinFuncion && <TemporizadorReservaButacas segundosRestantes={segundosRestantes} />}

          <form className="stack-form" onSubmit={pagar}>
            <div className="checkout-customer">
              <div>
                <span>Comprador</span>
                <strong>{espectador.nombre} {espectador.apellido}</strong>
              </div>
              <div>
                <span>Correo electrónico</span>
                <strong>{espectador.email}</strong>
              </div>
            </div>

            <h2>{esCambioProgramado ? 'Método de pago para la renovación' : 'Método de pago'}</h2>
            <SelectorMetodoPago
              metodos={metodos}
              modo={modoMetodo}
              alCambiarModo={establecerModoMetodo}
              idMetodoSeleccionado={idMetodoSeleccionado}
              alCambiarMetodoSeleccionado={establecerIdMetodoSeleccionado}
              tarjeta={tarjeta}
              alCambiarTarjeta={establecerTarjeta}
              guardarTarjeta={guardarTarjetaNueva}
              alCambiarGuardarTarjeta={establecerGuardarTarjetaNueva}
              forzarGuardado={soloMembresia}
            />

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={aceptado}
                onChange={(evento) => establecerAceptado(evento.target.checked)}
              />
              <span>
                He leído y acepto la{' '}
                <Link to="/privacidad" target="_blank" rel="noreferrer">
                  Política de privacidad
                </Link>{' '}
                y las{' '}
                <Link to="/normas" target="_blank" rel="noreferrer">
                  Normas del cine
                </Link>.
              </span>
            </label>

            {(error || errorReserva) && (
              <div className="info-box info-box--error">{error || errorReserva}</div>
            )}

            <button
              type="submit"
              className="primary-button"
              disabled={
                cargando
                || (!sinFuncion && funcionComenzada(funcion))
                || (soloMembresia && (!membresia || !cotizacion))
              }
            >
              {cargando
                ? 'Procesando…'
                : esCambioProgramado
                  ? 'Programar cambio'
                  : `Pagar $${formatearImporte(total)}`}
            </button>
            <p className="muted tiny">Pago de demostración · Usá datos de prueba</p>
          </form>
        </section>

        <ResumenPago
          soloCandy={soloCandy}
          soloMembresia={soloMembresia}
          peliculaId={peliculaId}
          pelicula={pelicula}
          funcion={funcion}
          membresia={membresia}
          cotizacionMembresia={cotizacion}
          totalEntradas={totalEntradas}
          totalCandy={totalCandy}
          total={total}
        />
      </div>
    </div>
  )
}
