import { Clock3 } from 'lucide-react'

export default function TemporizadorReservaButacas({ segundosRestantes }) {
  const etiquetaTiempoRestante = segundosRestantes === null
    ? null
    : `${Math.floor(segundosRestantes / 60)}:${String(segundosRestantes % 60).padStart(2, '0')}`
  const advertencia = segundosRestantes !== null && segundosRestantes <= 120

  return (
    <div
      className={`reservation-timer${advertencia ? ' is-warning' : ''}`}
      role="timer"
    >
      <Clock3 size={22} aria-hidden="true" />
      <div>
        <strong>
          {etiquetaTiempoRestante
            ? `${advertencia ? 'Tu reserva vence en' : 'Butacas reservadas por'} ${etiquetaTiempoRestante}`
            : 'Confirmando la reserva de tus butacas…'}
        </strong>
        <span>
          {advertencia
            ? 'Completá el pago para no perder tu selección.'
            : 'El tiempo comenzó al seleccionar la primera butaca.'}
        </span>
      </div>
    </div>
  )
}
