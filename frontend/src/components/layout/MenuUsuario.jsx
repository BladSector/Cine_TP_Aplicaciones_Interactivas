import { UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../../api/cliente'
import { useSesion } from '../../context/ContextoSesion'
import { useCompra } from '../../context/ContextoCompra'
import DialogoConfirmacion from '../common/DialogoConfirmacion'

export default function MenuUsuario({ alIngresar }) {
  const { espectador, esEspectador, cerrarSesion } = useSesion()
  const { tieneCompraActiva, cancelarCompraActiva } = useCompra()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const referenciaMenu = useRef(null)
  const [abierto, establecerAbierto] = useState(false)
  const [suscripcionRecibida, establecerSuscripcionRecibida] = useState(null)
  const [mostrarConfirmacionCerrarSesion, establecerMostrarConfirmacionCerrarSesion] = useState(false)
  const [cerrandoSesion, establecerCerrandoSesion] = useState(false)

  useEffect(() => {
    if (!esEspectador) {
      establecerSuscripcionRecibida(null)
      return undefined
    }
    let cancelado = false

    api.obtenerMembresiaActual()
      .then((datos) => {
        if (!cancelado) establecerSuscripcionRecibida(datos)
      })
      .catch(() => {
        if (!cancelado) establecerSuscripcionRecibida(null)
      })

    return () => {
      cancelado = true
    }
  }, [esEspectador, espectador?.id, ubicacion.pathname])

  useEffect(() => {
    function gestionarMembresia(evento) {
      establecerSuscripcionRecibida(evento.detail ?? null)
    }
    window.addEventListener('filmzone:membresia', gestionarMembresia)
    return () => window.removeEventListener('filmzone:membresia', gestionarMembresia)
  }, [])

  useEffect(() => {
    function cerrarConClicExterno(evento) {
      if (referenciaMenu.current && !referenciaMenu.current.contains(evento.target)) establecerAbierto(false)
    }
    document.addEventListener('mousedown', cerrarConClicExterno)
    return () => document.removeEventListener('mousedown', cerrarConClicExterno)
  }, [])

  async function alternarMenu() {
    const siguiente = !abierto
    establecerAbierto(siguiente)
    if (!siguiente) return

    try {
      establecerSuscripcionRecibida(await api.obtenerMembresiaActual())
    } catch {
      establecerSuscripcionRecibida(null)
    }
  }

  async function gestionarCierreSesion() {
    establecerCerrandoSesion(true)
    try {
      if (tieneCompraActiva) await cancelarCompraActiva()
      await cerrarSesion()
      establecerMostrarConfirmacionCerrarSesion(false)
      establecerAbierto(false)
      navegar('/')
    } finally {
      establecerCerrandoSesion(false)
    }
  }

  if (!esEspectador) {
    return (
      <button type="button" className="secondary-button" onClick={alIngresar}>
        Iniciar sesión
      </button>
    )
  }

  return (
    <>
      <div className="user-menu-container" ref={referenciaMenu}>
        <button
          type="button"
          className={`user-icon-button ${abierto ? 'is-active' : ''}`}
          aria-label="Abrir menú de mi cuenta"
          aria-expanded={abierto}
          title="Mi cuenta"
          onClick={alternarMenu}
        >
          <UserRound size={22} aria-hidden="true" />
        </button>

        {abierto && (
          <div className="dropdown-menu">
            <div className="dropdown-header">
              Hola, <strong>{espectador.nombre}</strong>
            </div>

            <NavLink to="/cuenta#entradas" className="dropdown-item" onClick={() => establecerAbierto(false)}>
              Mis tickets
            </NavLink>

            {suscripcionRecibida && (
              <NavLink to="/cuenta#membresia" className="dropdown-item" onClick={() => establecerAbierto(false)}>
                Membresía
              </NavLink>
            )}

            <NavLink to="/cuenta#perfil" className="dropdown-item" onClick={() => establecerAbierto(false)}>
              Editar Perfil
            </NavLink>

            <NavLink to="/cuenta#pagos" className="dropdown-item" onClick={() => establecerAbierto(false)}>
              Métodos de Pago
            </NavLink>

            <hr className="dropdown-divider" />

            <button
              type="button"
              className="dropdown-item text-danger"
              onClick={() => {
                establecerAbierto(false)
                establecerMostrarConfirmacionCerrarSesion(true)
              }}
            >
              Cerrar sesión
            </button>
          </div>
        )}
      </div>

      {mostrarConfirmacionCerrarSesion && (
        <DialogoConfirmacion
          titulo="Cerrar sesión"
          mensaje="¿Querés cerrar tu sesión en Film Zone?"
          etiquetaConfirmar="Cerrar sesión"
          peligro
          cargando={cerrandoSesion}
          alConfirmar={gestionarCierreSesion}
          alCancelar={() => establecerMostrarConfirmacionCerrarSesion(false)}
        />
      )}
    </>
  )
}
