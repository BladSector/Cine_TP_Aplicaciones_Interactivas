import { useEffect, useState } from 'react'
import Modal from '../common/Modal'
import DetalleTicket from '../tickets/DetalleTicket'
import { useCatalogo } from '../../context/ContextoCatalogo'
import { useCuenta } from '../../context/ContextoCuenta'
import { formatearFechaCorta, formatearImporte, horaCorta } from '../../utils/formato'

export default function ListaMisEntradas() {
  const { peliculas } = useCatalogo()
  const { comprobantes, cargando, error, recargarTickets } = useCuenta()
  const [seleccionado, establecerSeleccionado] = useState(null)
  const misTickets = [...(comprobantes || [])].sort((a, b) => b.id - a.id)

  useEffect(() => { recargarTickets() }, [recargarTickets])

  return (
    <section id="entradas" className="account-section">
      <div className="section-heading">
        <div><p className="eyebrow">Historial</p><h2>Mis tickets</h2></div>
      </div>
      {error ? (
        <div className="info-box info-box--error" role="alert">
          {error}
          <button type="button" className="secondary-button" onClick={recargarTickets}>Reintentar</button>
        </div>
      ) : cargando && misTickets.length === 0 ? (
        <p role="status">Cargando tus tickets…</p>
      ) : misTickets.length === 0 ? (
        <div className="info-box">Todavía no tenés compras. Elegí una función en cartelera.</div>
      ) : (
        <div className="ticket-list">
          {misTickets.map((comprobante) => {
            const primero = comprobante.entradas?.[0]
            const elementos = comprobante.itemsConsumo || []
            const compraSoloCandy = !primero && elementos.length > 0
            const cantidadProductosCandy = elementos.reduce(
              (total, elementoItem) => total + Number(elementoItem.cantidad || 0),
              0,
            )
            const resumenCandy = elementos
              .map((elementoItem) => `${elementoItem.cantidad} × ${elementoItem.producto}`)
              .join(' · ')
            return (
              <button key={comprobante.id} type="button" className="ticket-list-item" onClick={() => establecerSeleccionado(comprobante)}>
                <div>
                  <p className="eyebrow">Ticket #{comprobante.id}</p>
                  <h3 className={compraSoloCandy ? 'ticket-list-item__title--candy' : undefined}>
                    {compraSoloCandy ? 'Compra del Candy' : primero?.pelicula || 'Compra'}
                  </h3>
                  {compraSoloCandy ? (
                    <>
                      <p>{cantidadProductosCandy} consumible{cantidadProductosCandy !== 1 ? 's' : ''}</p>
                      <p>{resumenCandy}</p>
                    </>
                  ) : (
                    <>
                      <p>{formatearFechaCorta(primero?.fecha)} · {horaCorta(primero?.horario)}</p>
                      <p>{primero?.sala} · {(comprobante.entradas || []).map((evento) => evento.butaca).join(', ')}</p>
                    </>
                  )}
                </div>
                <div className="ticket-list-item__summary">
                  <span className={`status-pill status-pill--${String(comprobante.estado).toLowerCase()}`}>{String(comprobante.estado).replaceAll('_', ' ')}</span>
                  <strong>${formatearImporte(comprobante.total)}</strong>
                  <span>Ver ticket</span>
                </div>
              </button>
            )
          })}
        </div>
      )}
      {seleccionado && (
        <Modal titulo="Detalle de la compra" alCerrar={() => establecerSeleccionado(null)}>
          <DetalleTicket
            comprobante={seleccionado}
            permitirCancelacion
            pelicula={(peliculas || []).find(
              (pelicula) => pelicula.titulo === seleccionado.entradas?.[0]?.pelicula,
            )}
            alCancelarCompra={async (comprobanteActualizado) => {
              establecerSeleccionado(comprobanteActualizado)
              await recargarTickets()
            }}
          />
        </Modal>
      )}
    </section>
  )
}
