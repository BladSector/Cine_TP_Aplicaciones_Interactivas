import { useState } from 'react'
import { Link } from 'react-router-dom'
import DialogoConfirmacion from '../common/DialogoConfirmacion'
import {
  formatearFechaCorta,
  formatearFormatoFuncion,
  formatearIdioma,
  formatearImporte,
  etiquetaButaca,
  horaCorta,
} from '../../utils/formato'

export default function ResumenPedido({
  pelicula,
  funcion,
  butacasRecibidas,
  productosRecibidos,
  consumos,
  alLimpiarCandy,
  rutaEditarButacas,
  editarCandyEn,
  totalEntradas,
  totalCandy,
  total,
  pie,
  soloCandy = false,
  membresia = null,
  cotizacionMembresia = null,
}) {
  const [mostrarConfirmacionLimpiarCandy, establecerMostrarConfirmacionLimpiarCandy] = useState(false)

  if (membresia) {
    return (
      <aside className="order-summary">
        <div>
          <p className="eyebrow">Tu membresía</p>
          <h2>{membresia.nombre}</h2>
          <p className="muted">{membresia.descripcion}</p>
        </div>
        <div className="order-summary__block">
          <div className="order-summary__row">
            <span>Precio mensual</span>
            <strong>${formatearImporte(membresia.precioMensual)}</strong>
          </div>
          <ul className="order-summary__candy">
            {membresia.beneficios.map((beneficio) => (
              <li key={beneficio}>{beneficio}</li>
            ))}
          </ul>
        </div>
        <div className="order-summary__total">
          <span>
            {cotizacionMembresia?.tipo === 'CAMBIO_PROGRAMADO' ? 'A cobrar hoy' : 'Total a pagar'}
          </span>
          <strong>${formatearImporte(total)}</strong>
        </div>
        {cotizacionMembresia?.tipo === 'CAMBIO_PROGRAMADO' && (
          <div className="order-summary__scheduled">
            <span>Próximo cobro</span>
            <strong>${formatearImporte(cotizacionMembresia.importeRenovacion)}</strong>
            <small>{formatearFechaCorta(cotizacionMembresia.fechaInicio)}</small>
          </div>
        )}
        <p className="muted tiny">
          {cotizacionMembresia?.tipo === 'MEJORA_INMEDIATA_DIFERENCIA'
            ? 'Importe correspondiente a la diferencia entre planes'
            : cotizacionMembresia?.tipo === 'MEJORA_INMEDIATA_COMPLETA'
              ? 'El plan superior se activa hoy por un nuevo mes'
            : cotizacionMembresia?.tipo === 'CAMBIO_PROGRAMADO'
              ? 'El plan actual continúa vigente hasta su vencimiento'
              : 'IVA incluido · Vigencia de un mes'}
        </p>
        {pie}
      </aside>
    )
  }

  const productosSeleccionados = Object.entries(consumos || {})
    .map(([id, cantidadProducto]) => {
      const producto = productosRecibidos.find((elementoItem) => elementoItem.id === Number(id))
      return producto ? { ...producto, cantidadProducto } : null
    })
    .filter(Boolean)

  return (
    <aside className="order-summary">
      <div
        className={!soloCandy
          ? `order-summary__movie${pelicula?.portadaUrl ? '' : ' order-summary__movie--without-poster'}`
          : undefined}
      >
        {!soloCandy && pelicula?.portadaUrl && (
          <img
            className="order-summary__poster"
            src={pelicula.portadaUrl}
            alt={`Portada de ${pelicula.titulo}`}
          />
        )}
        <div>
          <p className="eyebrow">{soloCandy ? 'Tu pedido' : 'Tu noche de cine'}</p>
          <h2>{soloCandy ? 'Candy' : pelicula?.titulo}</h2>
          {!soloCandy && (
            <p className="muted">
              {pelicula?.duracion} min
              {funcion && (
                <>
                  {' · '}
                  {formatearFormatoFuncion(funcion.formato)} · {formatearIdioma(funcion.idioma)}
                </>
              )}
            </p>
          )}
        </div>
      </div>

      {funcion && (
        <div className="order-summary__block">
          <p>
            <strong>{formatearFechaCorta(funcion.fecha)}</strong>
          </p>
          <p>
            {horaCorta(funcion.horario)} · Función confirmada · {funcion.salaNombre}
          </p>
        </div>
      )}

      {butacasRecibidas?.length > 0 && (
        <div className="order-summary__block">
          <div className="order-summary__row">
            <span>
              {butacasRecibidas.length} entrada{butacasRecibidas.length > 1 ? 's' : ''} × ${formatearImporte(funcion?.precioEntrada)}
            </span>
            <strong>${formatearImporte(totalEntradas)}</strong>
          </div>
          <div className="order-summary__seats">
            {butacasRecibidas.map((butacaItem) => (
              <span key={butacaItem.id} className="seat-chip">
                {etiquetaButaca(butacaItem)}
              </span>
            ))}
            {rutaEditarButacas && (
              <Link to={rutaEditarButacas} className="order-summary__action-button">
                Editar butacas
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="order-summary__block">
        {productosSeleccionados.length === 0 ? (
          <div className="order-summary__empty-candy">
            <p className="muted">
              {soloCandy
                ? 'Todavía no seleccionaste productos.'
                : 'No agregaste productos del candy.'}
            </p>
            {editarCandyEn && (
              <Link to={editarCandyEn} className="order-summary__action-button">
                Volver al candy
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="order-summary__row">
              <span>{soloCandy ? 'Productos seleccionados' : 'Candy · opcional'}</span>
              <strong>${formatearImporte(totalCandy)}</strong>
            </div>
            <ul className="order-summary__candy">
              {productosSeleccionados.map((elementoItem) => (
                <li key={elementoItem.id}>
                  {elementoItem.cantidadProducto} × {elementoItem.nombre}
                </li>
              ))}
            </ul>
            {(editarCandyEn || alLimpiarCandy) && (
              <div className="order-summary__candy-actions">
                {editarCandyEn && (
                  <Link to={editarCandyEn} className="order-summary__action-button">
                    Editar candy
                  </Link>
                )}
                {alLimpiarCandy && (
                  <button
                    type="button"
                    className="order-summary__action-button order-summary__action-button--danger"
                    onClick={() => establecerMostrarConfirmacionLimpiarCandy(true)}
                  >
                    Quitar productos
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className="order-summary__total">
        <span>Total</span>
        <strong>${formatearImporte(total)}</strong>
      </div>
      <p className="muted tiny">IVA incluido · Sin cargos adicionales</p>

      {pie}

      {mostrarConfirmacionLimpiarCandy && (
        <DialogoConfirmacion
          titulo="Quitar productos"
          mensaje="¿Querés quitar todos los productos seleccionados del candy?"
          etiquetaConfirmar="Quitar productos"
          etiquetaCancelar="Conservar productos"
          peligro
          alConfirmar={() => {
            alLimpiarCandy()
            establecerMostrarConfirmacionLimpiarCandy(false)
          }}
          alCancelar={() => establecerMostrarConfirmacionLimpiarCandy(false)}
        />
      )}
    </aside>
  )
}
