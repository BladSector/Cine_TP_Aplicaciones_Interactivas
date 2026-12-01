import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import DialogoConfirmacion from '../common/DialogoConfirmacion'
import { api, mensajeError } from '../../api/cliente'
import { formatearFechaCorta, formatearImporte } from '../../utils/formato'

export default function PanelMembresia() {
  const [suscripcion, establecerSuscripcion] = useState(undefined)
  const [error, establecerError] = useState('')
  const [aviso, establecerAviso] = useState('')
  const [confirmarBajaVisible, establecerConfirmarBajaVisible] = useState(false)
  const [procesandoBaja, establecerProcesandoBaja] = useState(false)

  useEffect(() => {
    let cancelado = false
    api.obtenerMembresiaActual()
      .then((datos) => {
        if (!cancelado) establecerSuscripcion(datos)
      })
      .catch((errorCapturado) => {
        if (!cancelado) establecerError(mensajeError(errorCapturado))
      })
    return () => {
      cancelado = true
    }
  }, [])

  useEffect(() => {
    function gestionarMembresia(evento) {
      establecerSuscripcion(evento.detail ?? null)
      establecerError('')
    }
    window.addEventListener('filmzone:membresia', gestionarMembresia)
    return () => window.removeEventListener('filmzone:membresia', gestionarMembresia)
  }, [])

  async function confirmarBaja() {
    establecerProcesandoBaja(true)
    establecerError('')
    try {
      const nombre = suscripcion?.nombre
      await api.darDeBajaMembresia()
      establecerSuscripcion(null)
      window.dispatchEvent(new CustomEvent('filmzone:membresia', { detail: null }))
      establecerAviso(nombre ? `Diste de baja el plan ${nombre}.` : 'Diste de baja tu membresía.')
      establecerConfirmarBajaVisible(false)
    } catch (errorCapturado) {
      establecerError(mensajeError(errorCapturado))
      establecerConfirmarBajaVisible(false)
    } finally {
      establecerProcesandoBaja(false)
    }
  }

  return (
    <section id="membresia" className="account-section membership-account">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Club Film Zone</p>
          <h2>Tu membresía</h2>
        </div>
        {suscripcion && (
          <button
            type="button"
            className="membership-account__cancel"
            onClick={() => establecerConfirmarBajaVisible(true)}
          >
            Dar de baja
          </button>
        )}
      </div>

      {aviso && <div className="info-box">{aviso}</div>}
      {error && <div className="info-box info-box--error">{error}</div>}
      {suscripcion === undefined && !error && <div className="info-box">Cargando tu plan…</div>}
      {suscripcion === null && !error && (
        <div className="info-box">
          No tenés una membresía activa. <Link to="/club">Ver los planes</Link>
        </div>
      )}
      {suscripcion && (
        <div className="membership-account__body">
          <div>
            <p className="eyebrow">Plan actual</p>
            <h3>{suscripcion.nombre}</h3>
            <p className="muted">{suscripcion.descripcion}</p>
          </div>
          <p className="membership-account__price">
            ${formatearImporte(suscripcion.precioMensual)}
            <span> / mes</span>
          </p>
          <p>Activa hasta el {formatearFechaCorta(suscripcion.fechaFin)}.</p>
          {suscripcion.membresiaProgramadaId && (
            <div className="info-box">
              El {formatearFechaCorta(suscripcion.fechaCambioProgramado)} cambia a{' '}
              <strong>{suscripcion.membresiaProgramadaNombre}</strong>. El próximo cobro será de{' '}
              <strong>${formatearImporte(suscripcion.precioProgramado)}</strong>.
            </div>
          )}
          <ul className="membership-success__benefits">
            {suscripcion.beneficios.map((beneficio) => (
              <li key={beneficio}>
                <Check size={16} aria-hidden="true" />
                <span>{beneficio}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {confirmarBajaVisible && (
        <DialogoConfirmacion
          titulo="Dar de baja la membresía"
          mensaje={suscripcion?.membresiaProgramadaId
            ? `Se cancela ${suscripcion.nombre}, el cambio programado a ${suscripcion.membresiaProgramadaNombre} y los beneficios del club.`
            : `Se cancela ${suscripcion?.nombre || 'tu plan'} y dejás de tener los beneficios del club.`}
          etiquetaConfirmar="Dar de baja"
          peligro
          cargando={procesandoBaja}
          alConfirmar={confirmarBaja}
          alCancelar={() => establecerConfirmarBajaVisible(false)}
        />
      )}
    </section>
  )
}
