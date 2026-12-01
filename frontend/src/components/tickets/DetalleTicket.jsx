import { useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { api, mensajeError } from '../../api/cliente'
import { formatearFormatoFuncion, formatearIdioma, formatearImporte, horaCorta } from '../../utils/formato'
import DialogoConfirmacion from '../common/DialogoConfirmacion'

function nombreDiaSemana(valor) {
  if (!valor) return ''
  const etiqueta = new Date(`${valor}T00:00:00`).toLocaleDateString('es-AR', { weekday: 'long' })
  return etiqueta.charAt(0).toUpperCase() + etiqueta.slice(1)
}

function formatearNumeroFecha(valor) {
  if (!valor) return ''
  return new Date(`${valor}T00:00:00`).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function etiquetaEstado(valor) {
  return String(valor || '').replaceAll('_', ' ')
}

function formatearLimiteCancelacion(valor) {
  if (!valor) return ''
  return new Date(valor).toLocaleString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function agruparEntradas(entradas) {
  const grupos = []
  entradas.forEach((entrada) => {
    const clave = [
      entrada.pelicula,
      entrada.fecha,
      entrada.horario,
      entrada.sala,
      entrada.formato,
      entrada.idioma,
    ].join('|')
    const actual = grupos.find((grupo) => grupo.clave === clave)
    if (actual) {
      actual.butacas.push(entrada.butaca)
      actual.precio += Number(entrada.precio || 0)
      return
    }
    grupos.push({
      clave,
      pelicula: entrada.pelicula,
      fecha: entrada.fecha,
      horario: entrada.horario,
      sala: entrada.sala,
      formato: entrada.formato,
      idioma: entrada.idioma,
      butacas: [entrada.butaca],
      precio: Number(entrada.precio || 0),
    })
  })
  return grupos
}

function FilaComprobante({ etiqueta, valor }) {
  return (
    <div className="ticket-receipt__row">
      <dt>{etiqueta}</dt>
      <dd>{valor}</dd>
    </div>
  )
}

export default function DetalleTicket({ comprobante: comprobanteInicial, pelicula, permitirCancelacion = false, alCancelarCompra }) {
  const [comprobanteActualizado, establecerComprobanteActualizado] = useState(null)
  const comprobante = comprobanteActualizado?.id === comprobanteInicial.id ? comprobanteActualizado : comprobanteInicial
  const [ahora, establecerAhora] = useState(Date.now)
  const [error, establecerError] = useState('')
  const [cargando, establecerCargando] = useState(false)
  const [cancelandoCompra, establecerCancelandoCompra] = useState(false)
  const [mostrarConfirmacionCancelacion, establecerMostrarConfirmacionCancelacion] = useState(false)
  const [aviso, establecerAviso] = useState('')
  const [recargandoEstado, establecerRecargandoEstado] = useState(false)
  const [estadoDesactualizado, establecerEstadoDesactualizado] = useState(false)
  const cambioEnCurso = useRef(false)
  const ticketActualId = useRef(comprobanteInicial.id)
  ticketActualId.current = comprobanteInicial.id

  useEffect(() => {
    establecerComprobanteActualizado(null)
    establecerError('')
    establecerAviso('')
    establecerEstadoDesactualizado(false)
    establecerMostrarConfirmacionCancelacion(false)
  }, [comprobanteInicial])

  useEffect(() => {
    let temporizador
    const fechaLimite = comprobante.limiteCancelacion ? new Date(comprobante.limiteCancelacion).getTime() : NaN
    function actualizarReloj() {
      const instante = Date.now()
      establecerAhora(instante)
      const restante = fechaLimite - instante
      if (restante >= 0) {
        temporizador = setTimeout(actualizarReloj, Math.min(restante + 1, 2147483647))
      }
    }
    actualizarReloj()
    return () => clearTimeout(temporizador)
  }, [comprobante.id, comprobante.limiteCancelacion])

  async function recargarComprobante() {
    const ticketId = comprobante.id
    establecerRecargandoEstado(true)
    try {
      const tickets = await api.obtenerTickets()
      const actualizado = tickets.find((ticket) => ticket.id === ticketId)
      if (!actualizado) throw new Error('El ticket ya no está disponible.')
      if (ticketActualId.current === ticketId) {
        establecerComprobanteActualizado(actualizado)
        establecerEstadoDesactualizado(false)
      }
    } finally {
      establecerRecargandoEstado(false)
    }
  }

  async function descargarPdf() {
    establecerCargando(true)
    establecerError('')
    try {
      const archivoBinario = await api.obtenerTicketPdf(comprobante.id)
      const url = URL.createObjectURL(archivoBinario)
      const anclaje = document.createElement('a')
      anclaje.href = url
      anclaje.download = `ticket-${comprobante.id}.pdf`
      anclaje.click()
      URL.revokeObjectURL(url)
    } catch (errorCapturado) {
      establecerError(mensajeError(errorCapturado))
    } finally {
      establecerCargando(false)
    }
  }

  async function cancelarCompra() {
    if (cambioEnCurso.current || estadoDesactualizado) return
    cambioEnCurso.current = true
    const ticketId = comprobante.id
    establecerCancelandoCompra(true)
    establecerError('')
    try {
      const comprobanteActualizado = await api.cancelarCompra(ticketId)
      if (ticketActualId.current !== ticketId) return
      establecerComprobanteActualizado(comprobanteActualizado)
      establecerMostrarConfirmacionCancelacion(false)
      establecerAviso('La compra fue cancelada correctamente.')
      await alCancelarCompra?.(comprobanteActualizado)
    } catch (errorCapturado) {
      if (ticketActualId.current !== ticketId) return
      establecerError(mensajeError(errorCapturado))
      establecerMostrarConfirmacionCancelacion(false)
      if (errorCapturado.status === 409) {
        establecerEstadoDesactualizado(true)
        try {
          await recargarComprobante()
        } catch (errorRecarga) {
          if (ticketActualId.current === ticketId) {
            establecerError(`${mensajeError(errorCapturado)} No se pudo actualizar el ticket: ${mensajeError(errorRecarga)}`)
          }
        }
      }
    } finally {
      cambioEnCurso.current = false
      establecerCancelandoCompra(false)
    }
  }

  const entradas = comprobante.entradas || []
  const consumos = comprobante.itemsConsumo || []
  const funciones = agruparEntradas(entradas)
  const titulo = pelicula?.titulo
    || entradas[0]?.pelicula
    || (consumos.length > 0 ? 'Compra del Candy' : 'Compra de cine')
  const tienePelicula = funciones.length > 0
  const compraSoloCandy = !tienePelicula && consumos.length > 0
  const limite = formatearLimiteCancelacion(comprobante.limiteCancelacion)
  const fechaLimite = comprobante.limiteCancelacion ? new Date(comprobante.limiteCancelacion).getTime() : NaN
  const limiteVencido = Number.isFinite(fechaLimite) && Math.max(ahora, Date.now()) > fechaLimite
  const cancelacionPermitida = comprobante.cancelacionPermitida && !limiteVencido && !estadoDesactualizado
  const motivoCancelacion = limiteVencido && comprobante.cancelacionPermitida
    ? 'La compra solo puede cancelarse hasta 2 horas antes de la función.'
    : comprobante.motivoCancelacion

  return (
    <div className="ticket-detail ticket-receipt">
      <div className="ticket-receipt__hero">
        <div className={`ticket-detail__movie${pelicula?.portadaUrl ? '' : ' ticket-detail__movie--without-poster'}`}>
          {pelicula?.portadaUrl && (
            <img
              className="ticket-detail__poster"
              src={pelicula.portadaUrl}
              alt={`Portada de ${titulo}`}
            />
          )}
          <div className={`ticket-receipt__identity${compraSoloCandy ? ' ticket-receipt__identity--candy' : ''}`}>
            <p className="eyebrow">{tienePelicula ? 'Película confirmada' : 'Pedido confirmado'}</p>
            <h3>{titulo}</h3>
            <p className="ticket-receipt__number">Ticket #{comprobante.id}</p>
            <span className={`status-pill status-pill--${String(comprobante.estado).toLowerCase()}`}>
              {etiquetaEstado(comprobante.estado)}
            </span>
          </div>
        </div>
        <div className="ticket-qr" aria-label="Código QR del ticket">
          <QRCodeSVG value={comprobante.codigoQR} size={136} level="M" includeMargin />
          <span className="ticket-qr__manual-label">Código para ingreso manual</span>
          <code>{comprobante.codigoQR}</code>
        </div>
      </div>

      {funciones.map((funcion) => (
        <div key={funcion.clave} className="ticket-receipt__function">
          <section className="ticket-receipt__section">
            <h4>Función</h4>
            <p className="ticket-receipt__highlight">
              <span>Horario</span>
              <strong>{horaCorta(funcion.horario)}</strong>
            </p>
            <p className="ticket-receipt__when">
              <span>{nombreDiaSemana(funcion.fecha)}</span>
              <span>{formatearNumeroFecha(funcion.fecha)}</span>
            </p>
          </section>

          <section className="ticket-receipt__section">
            <h4>Sala y butacas</h4>
            <p className="ticket-receipt__highlight">
              <span>Butacas</span>
              <strong>{funcion.butacas.join(', ')}</strong>
            </p>
            <dl className="ticket-receipt__rows">
              <FilaComprobante etiqueta="Sala" valor={funcion.sala} />
              <FilaComprobante
                etiqueta="Formato"
                valor={`${formatearFormatoFuncion(funcion.formato)} · ${formatearIdioma(funcion.idioma)}`}
              />
              <FilaComprobante etiqueta="Valor" valor={`$${formatearImporte(funcion.precio)}`} />
            </dl>
          </section>
        </div>
      ))}

      <section className="ticket-receipt__section">
        <h4>Candy</h4>
        {consumos.length > 0 ? (
          <div className="ticket-detail__items">
            {consumos.map((elementoItem) => (
              <p key={elementoItem.id}>
                <span>{elementoItem.cantidad} × {elementoItem.producto}</span>
                <span>${formatearImporte(elementoItem.subtotal)}</span>
              </p>
            ))}
          </div>
        ) : (
          <p className="muted ticket-receipt__empty">No se agregaron productos del candy.</p>
        )}
      </section>

      <div className="ticket-total">
        <span>Total a pagar</span>
        <strong>${formatearImporte(comprobante.total)}</strong>
      </div>
      {aviso && <div className="info-box">{aviso}</div>}
      {error && <div className="info-box info-box--error">{error}</div>}
      {permitirCancelacion && cancelacionPermitida ? (
        <div className="ticket-cancellation-note">
          <strong>Podés cancelar esta compra.</strong>
          <span>
            {compraSoloCandy
              ? 'La opción estará disponible mientras el pedido no haya sido entregado.'
              : `Tenés tiempo hasta ${limite} (2 horas antes de la función).`}
          </span>
        </div>
      ) : permitirCancelacion && motivoCancelacion && !estadoDesactualizado ? (
        <p className="muted ticket-cancellation-unavailable">{motivoCancelacion}</p>
      ) : null}
      <div className="summary-actions">
        <button type="button" className="primary-button" onClick={descargarPdf} disabled={cargando}>
          {cargando ? 'Descargando…' : 'Descargar PDF'}
        </button>
        {permitirCancelacion && cancelacionPermitida && (
          <button type="button" className="danger-button" disabled={cancelandoCompra || recargandoEstado} onClick={() => establecerMostrarConfirmacionCancelacion(true)}>
            {compraSoloCandy ? 'Cancelar compra del Candy' : 'Cancelar compra'}
          </button>
        )}
        {estadoDesactualizado && (
          <button type="button" className="secondary-button" disabled={recargandoEstado} onClick={() => recargarComprobante().catch((errorRecarga) => establecerError(mensajeError(errorRecarga)))}>
            {recargandoEstado ? 'Actualizando…' : 'Actualizar estado'}
          </button>
        )}
      </div>

      {permitirCancelacion && cancelacionPermitida && mostrarConfirmacionCancelacion && (
        <DialogoConfirmacion
          titulo="Cancelar compra"
          mensaje={compraSoloCandy
            ? 'Se cancelarán todos los consumibles pendientes de este ticket.'
            : 'Se reembolsarán las entradas, se liberarán las butacas y se cancelarán los consumibles pendientes asociados.'}
          etiquetaConfirmar="Sí, cancelar compra"
          etiquetaCancelar="Conservar compra"
          peligro
          cargando={cancelandoCompra}
          alConfirmar={cancelarCompra}
          alCancelar={() => establecerMostrarConfirmacionCancelacion(false)}
        />
      )}
    </div>
  )
}
