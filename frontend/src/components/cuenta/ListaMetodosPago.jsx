import { useState } from 'react'
import { CreditCard, Plus, Trash2 } from 'lucide-react'
import { api, mensajeError } from '../../api/cliente'
import { useSesion } from '../../context/ContextoSesion'
import { valorProximoMes, metodoPagoVencido } from '../../utils/formato'
import Modal from '../common/Modal'
import DialogoConfirmacion from '../common/DialogoConfirmacion'
import TarjetaPago from '../common/TarjetaPago'
import SelectorMesVencimiento from '../compra/SelectorMesVencimiento'
import { TARJETA_VACIA, formatearNumeroTarjeta } from '../../utils/pago'

export default function ListaMetodosPago() {
  const { espectador, actualizarEspectador } = useSesion()
  const [mensaje, establecerMensaje] = useState('')
  const [error, establecerError] = useState('')
  const [mostrarFormularioTarjeta, establecerMostrarFormularioTarjeta] = useState(false)
  const [enviando, establecerEnviando] = useState(false)
  const [tarjeta, establecerTarjeta] = useState(TARJETA_VACIA)
  const [tarjetaAEliminar, establecerTarjetaAEliminar] = useState(null)

  function actualizarTarjeta(evento) {
    const { name: nombre, value: valor } = evento.target
    let siguienteValor = valor
    if (nombre === 'numero') siguienteValor = formatearNumeroTarjeta(valor)
    if (nombre === 'cvv') siguienteValor = valor.replace(/\D/g, '').slice(0, 4)
    if (nombre === 'nombreTitular') siguienteValor = valor.replace(/[^A-Za-zÀ-ÿ' -]/g, '')
    establecerTarjeta((anterior) => ({ ...anterior, [nombre]: siguienteValor }))
  }

  function cerrarFormularioTarjeta() {
    establecerMostrarFormularioTarjeta(false)
    establecerTarjeta(TARJETA_VACIA)
    establecerError('')
  }

  async function agregarTarjeta(evento) {
    evento.preventDefault()
    establecerError('')
    establecerMensaje('')
    try {
      if (metodoPagoVencido(tarjeta.fechaVencimiento)) {
        throw new Error('La fecha de vencimiento debe ser posterior a la fecha actual.')
      }
      establecerEnviando(true)
      await api.crearMetodoPago({
        numero: tarjeta.numero.replace(/\s/g, ''),
        fechaVencimiento: tarjeta.fechaVencimiento,
        nombreTitular: tarjeta.nombreTitular.trim(),
        cvv: tarjeta.cvv,
      })
      await actualizarEspectador(espectador.id)
      cerrarFormularioTarjeta()
      establecerMensaje('Tarjeta agregada correctamente.')
    } catch (errorCapturado) {
      establecerError(mensajeError(errorCapturado))
    } finally {
      establecerEnviando(false)
    }
  }

  async function eliminarTarjeta() {
    if (!tarjetaAEliminar) return
    establecerError('')
    establecerMensaje('')
    establecerEnviando(true)
    try {
      await api.eliminarMetodoPago(tarjetaAEliminar.id)
      await actualizarEspectador(espectador.id)
      establecerTarjetaAEliminar(null)
      establecerMensaje('Tarjeta eliminada.')
    } catch (errorCapturado) {
      establecerTarjetaAEliminar(null)
      establecerError(mensajeError(errorCapturado))
    } finally {
      establecerEnviando(false)
    }
  }

  const metodosPago = espectador.metodosDePago || []

  return (
    <section id="pagos" className="account-section account-section--wallet">
      <div className="wallet-heading">
        <div>
          <p className="eyebrow">Billetera</p>
          <h2>Métodos de pago</h2>
          <p className="muted">Elegí una tarjeta guardada al finalizar tu compra.</p>
        </div>
        <button type="button" className="primary-button" onClick={() => establecerMostrarFormularioTarjeta(true)}>
          <Plus size={18} aria-hidden="true" />
          Agregar tarjeta
        </button>
      </div>

      {mensaje && <div className="info-box">{mensaje}</div>}
      {error && !mostrarFormularioTarjeta && <div className="info-box info-box--error">{error}</div>}

      {metodosPago.length > 0 ? (
        <ul className="saved-card-grid">
          {metodosPago.map((metodo) => (
            <TarjetaPago as="li" key={metodo.id} metodo={metodo} tamanioIcono={23}>
              <button
                type="button"
                className="payment-card__delete"
                onClick={() => establecerTarjetaAEliminar(metodo)}
                aria-label={`Eliminar tarjeta terminada en ${metodo.ultimosNumeros}`}
                title="Eliminar tarjeta"
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </TarjetaPago>
          ))}
        </ul>
      ) : (
        <div className="wallet-empty">
          <CreditCard size={28} aria-hidden="true" />
          <div>
            <strong>Todavía no guardaste una tarjeta</strong>
            <p className="muted">Agregá una para pagar tus entradas más rápido.</p>
          </div>
        </div>
      )}

      {mostrarFormularioTarjeta && (
        <Modal titulo="Agregar método de pago" alCerrar={cerrarFormularioTarjeta} cierreDeshabilitado={enviando}>
          <TarjetaPago tarjeta={tarjeta} tamanioIcono={23} />

          <form className="stack-form payment-form" onSubmit={agregarTarjeta}>
            <label>
              Nombre y apellido del titular
              <input name="nombreTitular" value={tarjeta.nombreTitular} onChange={actualizarTarjeta} autoComplete="cc-name" required />
            </label>
            <label>
              Número de tarjeta
              <input name="numero" inputMode="numeric" maxLength="19" value={tarjeta.numero} onChange={actualizarTarjeta} autoComplete="cc-number" placeholder="0000 0000 0000 0000" required />
            </label>
            <div className="form-grid form-grid--two payment-form__row">
              <label>
                Vencimiento (mes y año)
                <SelectorMesVencimiento
                  minimo={valorProximoMes()}
                  valor={tarjeta.fechaVencimiento}
                  alCambiar={(fechaVencimiento) => establecerTarjeta((anterior) => ({ ...anterior, fechaVencimiento }))}
                />
              </label>
              <label>
                Código de seguridad
                <input type="password" name="cvv" inputMode="numeric" maxLength="4" value={tarjeta.cvv} onChange={actualizarTarjeta} autoComplete="cc-csc" placeholder="CVV" required />
              </label>
            </div>
            {error && <div className="info-box info-box--error">{error}</div>}
            <button type="submit" className="primary-button" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Guardar tarjeta'}
            </button>
          </form>
        </Modal>
      )}

      {tarjetaAEliminar && (
        <DialogoConfirmacion
          titulo="Eliminar tarjeta"
          mensaje={`¿Querés eliminar la tarjeta terminada en ${tarjetaAEliminar.ultimosNumeros}?`}
          etiquetaConfirmar="Eliminar"
          peligro
          cargando={enviando}
          alConfirmar={eliminarTarjeta}
          alCancelar={() => establecerTarjetaAEliminar(null)}
        />
      )}
    </section>
  )
}
