import { formatearFechaCorta, formatearImporte } from '../../utils/formato'

export default function PagoMembresia({
  membresia,
  cotizacion,
  planActual,
  esDiferenciaInmediata,
  esMejoraInmediata,
  esCambioProgramado,
}) {
  return (
    <>
      <p className="eyebrow">Confirmá tu membresía</p>
      <h1>
        {esCambioProgramado
          ? 'Programá tu próximo plan'
          : esMejoraInmediata
            ? 'Mejorá tu membresía'
            : 'Completá el pago'}
      </h1>
      <p>{cotizacion?.mensaje}</p>

      {cotizacion && (
        <div className="info-box membership-checkout-notice">
          {esCambioProgramado ? (
            <>
              <strong>Hoy no se realizará ningún cobro.</strong>
              <span>
                {planActual?.nombre} continuará hasta el {formatearFechaCorta(planActual?.fechaFin)}.
                {' '}El {formatearFechaCorta(cotizacion.fechaInicio)} comenzará {membresia?.nombre}
                {' '}y se cobrarán ${formatearImporte(cotizacion.importeRenovacion)}.
              </span>
              {planActual?.membresiaProgramadaId
                && planActual.membresiaProgramadaId !== membresia?.id && (
                  <span>
                    Este cambio reemplazará la programación anterior a{' '}
                    <strong>{planActual.membresiaProgramadaNombre}</strong>.
                  </span>
                )}
            </>
          ) : esMejoraInmediata ? (
            <>
              <strong>Hoy pagás ${formatearImporte(cotizacion.importeAhora)}.</strong>
              <span>
                {esDiferenciaInmediata
                  ? `El plan cambia inmediatamente y conserva el vencimiento del ${formatearFechaCorta(cotizacion.fechaFin)}.`
                  : `El plan superior se activa inmediatamente y tendrá vigencia hasta el ${formatearFechaCorta(cotizacion.fechaFin)}.`}
              </span>
            </>
          ) : (
            <>
              <strong>Hoy pagás ${formatearImporte(cotizacion.importeAhora)}.</strong>
              <span>La membresía estará activa hasta el {formatearFechaCorta(cotizacion.fechaFin)}.</span>
            </>
          )}
        </div>
      )}
    </>
  )
}
