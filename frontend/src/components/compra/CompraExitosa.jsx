import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import PaginaCompraExitosa from '../../pages/compra/PaginaCompraExitosa'
import DetalleTicket from '../tickets/DetalleTicket'
import { formatearFechaCorta, formatearImporte } from '../../utils/formato'

export default function CompraExitosa({
  comprobante,
  suscripcionRecibida,
  espectador,
  pelicula,
  membresia,
  soloCandy,
  esDiferenciaInmediata,
  esPrecioCompletoInmediato,
}) {
  if (suscripcionRecibida) {
    const tieneCambioProgramado = Boolean(suscripcionRecibida.membresiaProgramadaId)
    const beneficios = tieneCambioProgramado
      ? membresia?.beneficios || []
      : suscripcionRecibida.beneficios

    return (
      <PaginaCompraExitosa>
          <p className="eyebrow">
            {tieneCambioProgramado ? 'Cambio programado' : 'Membresía confirmada'}
          </p>
          <h1>
            {tieneCambioProgramado
              ? 'Tu próximo plan está confirmado'
              : 'Ya sos parte del Club Film Zone'}
          </h1>

          {tieneCambioProgramado ? (
            <p>
              <strong>{suscripcionRecibida.nombre}</strong> continúa activo hasta el{' '}
              {formatearFechaCorta(suscripcionRecibida.fechaFin)}. El{' '}
              {formatearFechaCorta(suscripcionRecibida.fechaCambioProgramado)} comenzará{' '}
              <strong>{suscripcionRecibida.membresiaProgramadaNombre}</strong> y se cobrarán{' '}
              <strong>${formatearImporte(suscripcionRecibida.precioProgramado)}</strong>.
            </p>
          ) : (
            <p>
              Enviamos la confirmación a <strong>{espectador.email}</strong>.{' '}
              Tu plan <strong>{suscripcionRecibida.nombre}</strong> está activo hasta el{' '}
              {formatearFechaCorta(suscripcionRecibida.fechaFin)}.
            </p>
          )}

          <ul className="membership-success__benefits">
            {beneficios.map((beneficio) => (
              <li key={beneficio}>
                <Check size={16} aria-hidden="true" />
                <span>{beneficio}</span>
              </li>
            ))}
          </ul>

          <p className="muted">
            {tieneCambioProgramado
              ? 'Hoy no se realizó ningún cobro.'
              : esDiferenciaInmediata
                ? `Pagaste $${formatearImporte(suscripcionRecibida.precioCobrado)} correspondientes a la diferencia entre planes.`
                : esPrecioCompletoInmediato
                  ? `Pagaste $${formatearImporte(suscripcionRecibida.precioCobrado)} por el nuevo mes de membresía.`
                  : `Pagaste $${formatearImporte(suscripcionRecibida.precioCobrado)} por este mes.`}
          </p>

          <Link to="/club" className="primary-button">
            Volver al Club
          </Link>
      </PaginaCompraExitosa>
    )
  }

  if (!comprobante) return null

  return (
    <PaginaCompraExitosa>
      <p className="eyebrow">Compra confirmada</p>
      <h1>{soloCandy ? '¡Tu pedido está listo!' : '¡Listo para la gran pantalla!'}</h1>
      <p>
        Enviamos el comprobante a <strong>{espectador.email}</strong>.{' '}
        {soloCandy ? (
          'Presentá el QR en el candy para retirar tus productos.'
        ) : (
          <>
            Tus entradas ya están listas. También podés verlas en{' '}
           <Link
             to="/cuenta#entradas"
             style={{ fontWeight: 700, textDecoration: 'underline', color: 'inherit' }}
           >
             Mis tickets
           </Link>
            .
          </>
        )}
      </p>
      <DetalleTicket comprobante={comprobante} pelicula={pelicula} />
    </PaginaCompraExitosa>
  )
}
