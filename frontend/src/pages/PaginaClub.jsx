import { useEffect, useRef, useState } from 'react'
import { Check, Crown, Star, Ticket } from 'lucide-react'
import { gsap } from 'gsap'
import { useNavigate } from 'react-router-dom'
import DialogoConfirmacion from '../components/common/DialogoConfirmacion'
import PanelAccesoCompra from '../components/cuenta/PanelAccesoCompra'
import { api, mensajeError } from '../api/cliente'
import { useSesion } from '../context/ContextoSesion'
import { useCompra } from '../context/ContextoCompra'
import { formatearFechaCorta, formatearImporte } from '../utils/formato'

const ICONOS_PLANES = [Ticket, Star, Crown]

export default function PaginaClub() {
  const navegar = useNavigate()
  const referenciaCuadricula = useRef(null)
  const { espectador, esEspectador } = useSesion()
  const { iniciarMembresia } = useCompra()
  const [accesoAbierto, establecerAccesoAbierto] = useState(false)
  const [idPendiente, establecerIdPendiente] = useState(null)
  const [suscripcion, establecerSuscripcion] = useState(null)
  const [membresias, establecerMembresias] = useState([])
  const [cargando, establecerCargando] = useState(true)
  const [error, establecerError] = useState('')
  const [aviso, establecerAviso] = useState('')
  const [confirmarBajaVisible, establecerConfirmarBajaVisible] = useState(false)
  const [procesandoBaja, establecerProcesandoBaja] = useState(false)

  useEffect(() => {
    let cancelado = false
    api.obtenerMembresias()
      .then((datos) => {
        if (!cancelado) establecerMembresias(datos || [])
      })
      .catch((errorCapturado) => {
        if (!cancelado) establecerError(mensajeError(errorCapturado))
      })
      .finally(() => {
        if (!cancelado) establecerCargando(false)
      })
    return () => {
      cancelado = true
    }
  }, [])

  useEffect(() => {
    let cancelado = false
    api.obtenerMembresiaActual()
      .then((datos) => {
        if (!cancelado) establecerSuscripcion(datos)
      })
      .catch(() => {
        if (!cancelado) establecerSuscripcion(null)
      })
    return () => {
      cancelado = true
    }
  }, [espectador?.id])

  useEffect(() => {
    function gestionarMembresia(evento) {
      establecerSuscripcion(evento.detail ?? null)
    }
    window.addEventListener('filmzone:membresia', gestionarMembresia)
    return () => window.removeEventListener('filmzone:membresia', gestionarMembresia)
  }, [])

  useEffect(() => {
    const cuadricula = referenciaCuadricula.current
    if (!cuadricula || membresias.length === 0) return undefined
    const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducirMovimiento) return undefined

    const tarjetas = cuadricula.querySelectorAll('.membership-card')
    const animacion = gsap.fromTo(
      tarjetas,
      { y: 42, autoAlpha: 0 },
      {
        y: 0,
        autoAlpha: 1,
        duration: 0.75,
        stagger: 0.14,
        ease: 'power3.out',
        clearProps: 'transform,opacity,visibility',
      },
    )
    return () => animacion.kill()
  }, [membresias])

  function elevarTarjeta(evento) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.to(evento.currentTarget, { y: -10, duration: 0.28, ease: 'power2.out' })
  }

  function descartarTarjeta(evento) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.to(evento.currentTarget, { y: 0, duration: 0.28, ease: 'power2.out' })
  }

  function irAlPago(membresiaId) {
    iniciarMembresia(membresiaId)
    navegar('/club/pago')
  }

  function adquirir(membresiaId) {
    establecerAviso('')
    establecerIdPendiente(membresiaId)
    if (!esEspectador || !espectador.emailVerificado) {
      establecerAccesoAbierto(true)
      return
    }
    irAlPago(membresiaId)
  }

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
    <section className="club-page">
      <header className="club-page__heading">
        <p className="eyebrow">Club Film Zone</p>
        <h1>Membresías disponibles</h1>
      </header>

      {aviso && <div className="info-box">{aviso}</div>}
      {suscripcion && (
        <div className="info-box">
          Tu plan <strong>{suscripcion.nombre}</strong> está activo hasta el{' '}
          {formatearFechaCorta(suscripcion.fechaFin)}.{' '}
          {suscripcion.membresiaProgramadaId ? (
            <>
              El {formatearFechaCorta(suscripcion.fechaCambioProgramado)} comenzará{' '}
              <strong>{suscripcion.membresiaProgramadaNombre}</strong> por{' '}
              <strong>${formatearImporte(suscripcion.precioProgramado)}</strong>.
            </>
          ) : (
            'Si ya tenés uno, podés cambiarlo o darlo de baja.'
          )}
        </div>
      )}
      {suscripcion && !suscripcion.membresiaProgramadaId && (
        <div className="membership-change-rule">
          <strong>¿Querés cambiar de plan?</strong>
          <span>
            Durante los primeros 7 días, una mejora se cobra solo por la diferencia.
            Después de ese plazo, se cobra el precio completo y el plan superior se activa en el momento.
            Si elegís un plan menor, el cambio comienza al vencer el actual.
          </span>
        </div>
      )}

      {cargando && <div className="info-box">Cargando membresías…</div>}
      {error && <div className="info-box info-box--error">{error}</div>}
      {!cargando && !error && membresias.length === 0 && (
        <div className="info-box">Todavía no hay membresías cargadas.</div>
      )}

      <div className="membership-grid" ref={referenciaCuadricula}>
        {membresias.map((membresia, indice) => {
          const Icono = ICONOS_PLANES[indice % ICONOS_PLANES.length]
          const esActual = suscripcion?.membresiaId === membresia.id
          const esProgramada = suscripcion?.membresiaProgramadaId === membresia.id
          return (
            <article
              key={membresia.id}
              className={`membership-card${membresia.destacada ? ' membership-card--featured' : ''}${esActual ? ' membership-card--current' : ''}`}
              onMouseEnter={elevarTarjeta}
              onMouseLeave={descartarTarjeta}
            >
              {membresia.destacada && <span className="membership-card__badge">Recomendada</span>}
              <div className="membership-card__icon" aria-hidden="true">
                <Icono size={22} />
              </div>
              <h2>{membresia.nombre}</h2>
              <p className="membership-card__price">
                ${formatearImporte(membresia.precioMensual)}
                <span> / mes</span>
              </p>
              <p className="muted">{membresia.descripcion}</p>
              <ul>
                {membresia.beneficios.map((beneficio) => (
                  <li key={beneficio}>
                    <Check size={16} aria-hidden="true" />
                    <span>{beneficio}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className={`${esActual ? 'secondary-button' : 'primary-button'} membership-card__action`}
                disabled={esProgramada}
                onClick={() => (esActual ? establecerConfirmarBajaVisible(true) : adquirir(membresia.id))}
              >
                {esActual
                  ? 'Dar de baja'
                  : esProgramada
                    ? 'Cambio programado'
                    : suscripcion
                      ? 'Cambiar a este plan'
                      : 'Adquirir'}
              </button>
            </article>
          )
        })}
      </div>

      <PanelAccesoCompra
        abierto={accesoAbierto}
        descripcionCompra="Necesitás una cuenta para adquirir una membresía del Club Film Zone."
        alCerrar={() => establecerAccesoAbierto(false)}
        alCompletar={() => {
          establecerAccesoAbierto(false)
          if (idPendiente) irAlPago(idPendiente)
        }}
      />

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
