import { Check, CreditCard } from 'lucide-react'
import { metodoPagoVencido } from '../../utils/formato'
import { numeroVistaPreviaTarjeta, formatearVencimiento } from '../../utils/pago'

export default function TarjetaPago({ as: Etiqueta = 'div', metodo, tarjeta, seleccionado = false, tamanioIcono = 22, children }) {
  const vistaPrevia = Boolean(tarjeta)
  const vencido = !vistaPrevia && metodoPagoVencido(metodo.fechaVencimiento)
  const titular = vistaPrevia
    ? tarjeta.nombreTitular || 'NOMBRE Y APELLIDO'
    : metodo.titular || [metodo.nombre, metodo.apellido].filter(Boolean).join(' ') || 'NOMBRE Y APELLIDO'

  return (
    <Etiqueta
      className={`payment-card${vistaPrevia ? ' payment-card--preview' : ''}${vencido ? ' is-expired' : ''}`}
      aria-label={vistaPrevia ? 'Vista previa de la tarjeta' : undefined}
    >
      <div className="payment-card__top">
        <span className="payment-card__chip" aria-hidden="true" />
        <CreditCard size={tamanioIcono} aria-hidden="true" />
      </div>
      <div className="payment-card__number">
        {vistaPrevia ? numeroVistaPreviaTarjeta(tarjeta.numero) : `•••• •••• •••• ${metodo.ultimosNumeros}`}
      </div>
      <div className="payment-card__details">
        <div>
          <span>Titular</span>
          <strong>{titular}</strong>
        </div>
        <div>
          <span>Vence</span>
          <strong>{formatearVencimiento(vistaPrevia ? tarjeta.fechaVencimiento : metodo.fechaVencimiento)}</strong>
        </div>
      </div>
      {vencido && <span className="payment-card__status">Vencida</span>}
      {seleccionado && !vencido && (
        <span className="payment-card__selected">
          <Check size={14} aria-hidden="true" />
          Seleccionada
        </span>
      )}
      {children}
    </Etiqueta>
  )
}
