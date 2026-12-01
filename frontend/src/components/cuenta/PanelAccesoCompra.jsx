import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSesion } from '../../context/ContextoSesion'
import useDialogo from '../../hooks/useDialogo'
import VerificacionCorreo from './auth/VerificacionCorreo'
import FormularioIngreso from './auth/FormularioIngreso'
import RecuperacionContrasenia from './auth/RecuperacionContrasenia'
import FormularioRegistro from './auth/FormularioRegistro'

const FORMULARIO_VACIO = {
  email: '',
  contrasenia: '',
  nombre: '',
  apellido: '',
  contraseniaConfirmacion: '',
}

export default function PanelAccesoCompra({
  abierto,
  alCerrar,
  alCompletar,
  compra = true,
  descripcionCompra,
}) {
  const {
    espectador,
    iniciarSesionEspectador,
    registrarEspectador,
    verificarCorreoEspectador,
    errorAutenticacion,
    establecerErrorAutenticacion,
    cargando: cargandoAutenticacion,
  } = useSesion()
  const [modo, establecerModo] = useState('login')
  const [formulario, establecerFormulario] = useState(FORMULARIO_VACIO)
  const [enviando, establecerEnviando] = useState(false)
  const [aviso, establecerAviso] = useState('')
  const [recuperacionAbierta, establecerRecuperacionAbierta] = useState(false)
  const [recuperacionOcupada, establecerRecuperacionOcupada] = useState(false)
  const ocupado = enviando || recuperacionOcupada
  const { referenciaDialogo, solicitarCierre } = useDialogo({ abierto, alCerrar, cierreDeshabilitado: ocupado })
  const referenciaVerificacionCompletada = useRef(false)
  const requiereVerificacionCorreo = Boolean(espectador && !espectador.emailVerificado)

  useEffect(() => {
    if (abierto) return
    establecerFormulario(FORMULARIO_VACIO)
    establecerModo('login')
    establecerAviso('')
    establecerRecuperacionAbierta(false)
  }, [abierto])

  useEffect(() => {
    if (!abierto) {
      referenciaVerificacionCompletada.current = false
      return
    }
    if (cargandoAutenticacion || !espectador?.emailVerificado || referenciaVerificacionCompletada.current) return

    referenciaVerificacionCompletada.current = true
    alCompletar()
  }, [abierto, cargandoAutenticacion, espectador?.emailVerificado, alCompletar])

  if (!abierto) return null

  function actualizarCampo(evento) {
    establecerFormulario((anterior) => ({ ...anterior, [evento.target.name]: evento.target.value }))
  }

  function cambiarModo(siguienteModo) {
    establecerModo(siguienteModo)
    establecerFormulario((anterior) => ({ ...FORMULARIO_VACIO, email: anterior.email }))
    establecerErrorAutenticacion('')
    establecerAviso('')
    establecerRecuperacionAbierta(false)
  }

  function abrirRecuperacion() {
    establecerRecuperacionAbierta(true)
    establecerErrorAutenticacion('')
    establecerAviso('')
  }

  function completarRecuperacion(correo) {
    establecerFormulario((anterior) => ({ ...anterior, email: correo, contrasenia: '' }))
    establecerRecuperacionAbierta(false)
    establecerModo('login')
    establecerAviso('Contraseña actualizada. Ya podés iniciar sesión.')
  }

  async function iniciarSesion(evento) {
    evento.preventDefault()
    establecerEnviando(true)
    establecerErrorAutenticacion('')

    try {
      const cuentaIngresada = await iniciarSesionEspectador(formulario.email, formulario.contrasenia)
      if (cuentaIngresada.emailVerificado) {
        referenciaVerificacionCompletada.current = true
        alCompletar()
      }
    } catch (error) {
      establecerErrorAutenticacion((actual) => actual || error.message || 'No se pudo iniciar sesión.')
    } finally {
      establecerEnviando(false)
    }
  }

  async function registrarCuenta(evento) {
    evento.preventDefault()
    establecerErrorAutenticacion('')

    if (formulario.contrasenia !== formulario.contraseniaConfirmacion) {
      establecerErrorAutenticacion('Las contraseñas no coinciden.')
      return
    }

    establecerEnviando(true)
    try {
      await registrarEspectador(formulario)
    } catch (error) {
      establecerErrorAutenticacion((actual) => actual || error.message || 'No se pudo crear la cuenta.')
    } finally {
      establecerEnviando(false)
    }
  }

  async function verificarCorreo() {
    establecerEnviando(true)
    establecerErrorAutenticacion('')
    try {
      await verificarCorreoEspectador()
      referenciaVerificacionCompletada.current = true
      alCompletar()
    } catch {
      // AuthContext conserva el mensaje enviado por el backend.
    } finally {
      establecerEnviando(false)
    }
  }

  const titulo = requiereVerificacionCorreo
    ? 'Verificá tu correo'
    : recuperacionAbierta
      ? 'Restablecé tu contraseña'
      : 'Ingresá a tu cuenta'

  return createPortal(
    <div className="auth-drawer-backdrop" role="presentation" onMouseDown={solicitarCierre}>
      <aside
        ref={referenciaDialogo}
        tabIndex={-1}
        className="auth-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onMouseDown={(evento) => evento.stopPropagation()}
      >
        <header className="auth-drawer__header">
          <div>
            <p className="eyebrow">{compra ? 'Continuar compra' : 'Mi cuenta'}</p>
            <h2>{titulo}</h2>
          </div>
          <button type="button" className="modal-close" onClick={solicitarCierre} disabled={ocupado} aria-label="Cerrar">
            &times;
          </button>
        </header>

        <div className="auth-drawer__body">
          {requiereVerificacionCorreo ? (
            <VerificacionCorreo
              correo={espectador.email}
              error={errorAutenticacion}
              enviando={enviando}
              alVerificar={verificarCorreo}
            />
          ) : recuperacionAbierta ? (
            <RecuperacionContrasenia
              correoInicial={formulario.email}
              alCancelar={() => establecerRecuperacionAbierta(false)}
              alCompletar={completarRecuperacion}
              alCambiarOcupado={establecerRecuperacionOcupada}
            />
          ) : (
            <>
              <p className="muted">
                {compra
                  ? descripcionCompra || 'Necesitás una cuenta para reservar tus butacas.'
                  : 'Ingresá para consultar tus entradas, tarjetas y datos personales.'}
              </p>

              <div className="auth-tabs">
                <button
                  type="button"
                  className={modo === 'login' ? 'is-active' : ''}
                  onClick={() => cambiarModo('login')}
                  disabled={ocupado}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  className={modo === 'register' ? 'is-active' : ''}
                  onClick={() => cambiarModo('register')}
                  disabled={ocupado}
                >
                  Nueva cuenta
                </button>
              </div>

              {modo === 'login' ? (
                <FormularioIngreso
                  formulario={formulario}
                  error={errorAutenticacion}
                  aviso={aviso}
                  enviando={enviando}
                  compra={compra}
                  alCambiar={actualizarCampo}
                  alEnviar={iniciarSesion}
                  alOlvidarContrasenia={abrirRecuperacion}
                />
              ) : (
                <FormularioRegistro
                  formulario={formulario}
                  error={errorAutenticacion}
                  enviando={enviando}
                  alCambiar={actualizarCampo}
                  alEnviar={registrarCuenta}
                />
              )}
            </>
          )}
        </div>
      </aside>
    </div>,
    document.body,
  )
}
