import { Mail } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../../api/cliente'

const FORMULARIO_VACIO = {
  email: '',
  nuevaContrasenia: '',
  nuevaContraseniaConfirmacion: '',
}

export default function RecuperacionContrasenia({
  correoInicial = '',
  correoFijo = false,
  etiquetaCancelar = 'Volver a iniciar sesión',
  alCancelar,
  alCompletar,
  alCambiarOcupado,
}) {
  const [paso, establecerPaso] = useState('request')
  const [correoRecibido, establecerCorreoRecibido] = useState(null)
  const [formulario, establecerFormulario] = useState({ ...FORMULARIO_VACIO, email: correoInicial })
  const [error, establecerError] = useState('')
  const [enviando, establecerEnviando] = useState(false)

  useEffect(() => {
    alCambiarOcupado?.(enviando)
    return () => alCambiarOcupado?.(false)
  }, [enviando, alCambiarOcupado])

  function actualizarCampo(campo, valor) {
    establecerFormulario((anterior) => ({ ...anterior, [campo]: valor }))
  }

  async function solicitarRecuperacion(evento) {
    evento.preventDefault()
    establecerEnviando(true)
    establecerError('')

    try {
      const resultado = await api.solicitarRecuperacion(formulario.email)
      establecerCorreoRecibido(resultado)
      establecerPaso('mail')
    } catch (errorSolicitud) {
      establecerError(mensajeError(errorSolicitud))
    } finally {
      establecerEnviando(false)
    }
  }

  async function finalizarRecuperacion(evento) {
    evento.preventDefault()
    establecerError('')

    if (formulario.nuevaContrasenia !== formulario.nuevaContraseniaConfirmacion) {
      establecerError('Las contraseñas no coinciden.')
      return
    }

    establecerEnviando(true)
    try {
      await api.recuperarContrasenia({
        email: correoRecibido.email,
        token: correoRecibido.token,
        nuevaContrasenia: formulario.nuevaContrasenia,
        nuevaContraseniaConfirmacion: formulario.nuevaContraseniaConfirmacion,
      })
      alCompletar(correoRecibido.email)
    } catch (errorSolicitud) {
      establecerError(mensajeError(errorSolicitud))
    } finally {
      establecerEnviando(false)
    }
  }

  if (paso === 'request') {
    return (
      <form className="stack-form" onSubmit={solicitarRecuperacion}>
        {correoFijo ? (
          <>
            <div className="recovery-recipient">
              <Mail size={20} aria-hidden="true" />
              <div>
                <span>Enviar correo a</span>
                <strong>{formulario.email}</strong>
              </div>
            </div>
            <p className="muted">Recibirás un enlace para elegir una contraseña nueva.</p>
          </>
        ) : (
          <>
            <p>Ingresá el correo asociado a tu cuenta.</p>
            <label>
              Correo electrónico
              <input
                type="email"
                value={formulario.email}
                onChange={(evento) => actualizarCampo('email', evento.target.value)}
                required
                autoFocus
              />
            </label>
          </>
        )}

        {error && <div className="info-box info-box--error">{error}</div>}

        <button type="submit" className="primary-button" disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar correo'}
        </button>
        <button type="button" className="text-button auth-recovery-link" onClick={alCancelar} disabled={enviando}>
          {etiquetaCancelar}
        </button>
      </form>
    )
  }

  if (paso === 'mail') {
    return (
      <div className="simulated-mail simulated-mail--inbox">
        <div className="simulated-mail__heading">
          <Mail size={22} aria-hidden="true" />
          <div>
            <p className="eyebrow">Correo simulado</p>
            <strong>Restablecé tu contraseña</strong>
          </div>
        </div>
        <p>Enviamos un correo a <strong>{correoRecibido.email}</strong>.</p>
        <p>Usá el enlace del mensaje para elegir una contraseña nueva.</p>
        <button type="button" className="primary-button" onClick={() => establecerPaso('password')}>
          Restablecer contraseña
        </button>
        <small>Este correo es una simulación y no se envía fuera de la aplicación.</small>
      </div>
    )
  }

  return (
    <form className="stack-form" onSubmit={finalizarRecuperacion}>
      <label>
        Nueva contraseña
        <input
          type="password"
          value={formulario.nuevaContrasenia}
          onChange={(evento) => actualizarCampo('nuevaContrasenia', evento.target.value)}
          minLength="4"
          required
          autoFocus
        />
      </label>

      <label>
        Repetir contraseña
        <input
          type="password"
          value={formulario.nuevaContraseniaConfirmacion}
          onChange={(evento) => actualizarCampo('nuevaContraseniaConfirmacion', evento.target.value)}
          minLength="4"
          required
        />
      </label>

      {error && <div className="info-box info-box--error">{error}</div>}

      <button type="submit" className="primary-button" disabled={enviando}>
        {enviando ? 'Actualizando…' : 'Guardar contraseña'}
      </button>
    </form>
  )
}
