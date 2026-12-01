import { valorProximoMes, metodoPagoVencido } from '../../utils/formato'
import { formatearNumeroTarjeta } from '../../utils/pago'
import TarjetaPago from '../common/TarjetaPago'
import SelectorMesVencimiento from './SelectorMesVencimiento'

export default function SelectorMetodoPago({
  metodos,
  modo,
  alCambiarModo,
  idMetodoSeleccionado,
  alCambiarMetodoSeleccionado,
  tarjeta,
  alCambiarTarjeta,
  guardarTarjeta,
  alCambiarGuardarTarjeta,
  forzarGuardado = false,
}) {
  const requiereTarjetaNueva = modo === 'new' || metodos.length === 0

  function actualizarTarjeta(campo, valor) {
    alCambiarTarjeta((anterior) => ({ ...anterior, [campo]: valor }))
  }

  return (
    <>
      {metodos.length > 0 && (
        <div className="auth-tabs">
          <button
            type="button"
            className={modo === 'saved' ? 'is-active' : ''}
            onClick={() => alCambiarModo('saved')}
          >
            Tarjeta guardada
          </button>
          <button
            type="button"
            className={modo === 'new' ? 'is-active' : ''}
            onClick={() => alCambiarModo('new')}
          >
            Nueva tarjeta
          </button>
        </div>
      )}

      {modo === 'saved' && metodos.length > 0 ? (
        <div className="checkout-card-options" role="radiogroup" aria-label="Tarjetas guardadas">
          {metodos.map((metodo) => {
            const vencido = metodoPagoVencido(metodo.fechaVencimiento)
            const seleccionado = idMetodoSeleccionado === String(metodo.id)
            return (
              <label key={metodo.id} className="payment-card-option">
                <input
                  type="radio"
                  name="metodoDePago"
                  value={metodo.id}
                  checked={seleccionado}
                  disabled={vencido}
                  onChange={(evento) => alCambiarMetodoSeleccionado(evento.target.value)}
                />
                <TarjetaPago metodo={metodo} seleccionado={seleccionado} />
              </label>
            )
          })}
        </div>
      ) : (
        <div className="checkout-new-card">
          <TarjetaPago tarjeta={tarjeta} />

          <div className="form-grid payment-card-grid">
            <label className="full">
              Titular de la tarjeta
              <input
                value={tarjeta.nombreTitular}
                onChange={(evento) => actualizarTarjeta('nombreTitular', evento.target.value)}
                required={requiereTarjetaNueva}
              />
            </label>
            <label className="full">
              Número de tarjeta
              <input
                value={tarjeta.numero}
                onChange={(evento) => actualizarTarjeta('numero', formatearNumeroTarjeta(evento.target.value))}
                placeholder="0000 0000 0000 0000"
                inputMode="numeric"
                maxLength="19"
                required={requiereTarjetaNueva}
              />
            </label>
            <label>
              Vencimiento (mes y año)
              <SelectorMesVencimiento
                minimo={valorProximoMes()}
                valor={tarjeta.fechaVencimiento}
                alCambiar={(fechaVencimiento) => actualizarTarjeta('fechaVencimiento', fechaVencimiento)}
              />
            </label>
            <label className="payment-card-grid__cvv">
              CVV
              <input
                type="password"
                value={tarjeta.cvv}
                onChange={(evento) => actualizarTarjeta('cvv', evento.target.value.replace(/\D/g, '').slice(0, 4))}
                inputMode="numeric"
                maxLength="4"
                required={requiereTarjetaNueva}
              />
            </label>
          </div>
          {!forzarGuardado && (
            <label className="checkbox-row checkout-save-card">
              <input
                type="checkbox"
                checked={guardarTarjeta}
                onChange={(evento) => alCambiarGuardarTarjeta(evento.target.checked)}
              />
              <span>Guardar esta tarjeta para futuras compras.</span>
            </label>
          )}
        </div>
      )}
    </>
  )
}
