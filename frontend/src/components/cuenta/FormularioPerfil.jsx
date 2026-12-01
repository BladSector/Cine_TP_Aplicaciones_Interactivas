import { useEffect, useState } from 'react'
import { KeyRound, Mail } from 'lucide-react'
import { api, mensajeError } from '../../api/cliente'
import { useSesion } from '../../context/ContextoSesion'
import Modal from '../common/Modal'
import RecuperacionContrasenia from './auth/RecuperacionContrasenia'

export default function FormularioPerfil() {
  const { espectador, actualizarEspectador, verificarCorreoEspectador } = useSesion()
  const [mensaje, establecerMensaje] = useState('')
  const [error, establecerError] = useState('')
  const [perfil, establecerPerfil] = useState({ nombre: '', apellido: '', email: '' })
  const [correoVerificacion, establecerCorreoVerificacion] = useState('')
  const [errorVerificacion, establecerErrorVerificacion] = useState('')
  const [verificando, establecerVerificando] = useState(false)
  const [recuperacionAbierta, establecerRecuperacionAbierta] = useState(false)
  const [recuperacionOcupada, establecerRecuperacionOcupada] = useState(false)

  useEffect(() => {
    if (espectador) {
      establecerPerfil({
        nombre: espectador.nombre,
        apellido: espectador.apellido,
        email: espectador.email,
      })
    }
  }, [espectador])

  function actualizar(establecerValor) {
    return (evento) => establecerValor((anterior) => ({ ...anterior, [evento.target.name]: evento.target.value }))
  }

  async function guardarPerfil(evento) {
    evento.preventDefault()
    establecerError('')
    establecerMensaje('')
    try {
      const correoModificado = perfil.email.trim().toLowerCase() !== espectador.email.trim().toLowerCase()
      const actualizado = await api.actualizarEspectador(espectador.id, perfil)
      await actualizarEspectador(actualizado.id)
      if (correoModificado) {
        establecerCorreoVerificacion(actualizado.email)
        establecerErrorVerificacion('')
        establecerMensaje('Tus datos se actualizaron. Confirmá el nuevo correo para volver a habilitar las compras.')
      } else {
        establecerMensaje('Tus datos se actualizaron correctamente.')
      }
    } catch (errorCapturado) {
      establecerError(mensajeError(errorCapturado))
    }
  }

  async function confirmarNuevoCorreo() {
    establecerVerificando(true)
    establecerErrorVerificacion('')
    try {
      await verificarCorreoEspectador()
      establecerCorreoVerificacion('')
      establecerMensaje('Tu nuevo correo fue verificado correctamente.')
    } catch (errorCapturado) {
      establecerErrorVerificacion(mensajeError(errorCapturado))
    } finally {
      establecerVerificando(false)
    }
  }

  return (
    <section id="perfil" className="account-section">
      <h2>Editar perfil</h2>
      {mensaje && <div className="info-box">{mensaje}</div>}
      {error && <div className="info-box info-box--error">{error}</div>}

      <form className="stack-form" onSubmit={guardarPerfil}>
        <label>
          Nombre
          <input name="nombre" value={perfil.nombre} onChange={actualizar(establecerPerfil)} required />
        </label>
        <label>
          Apellido
          <input name="apellido" value={perfil.apellido} onChange={actualizar(establecerPerfil)} required />
        </label>
        <label>
          Email
          <input type="email" name="email" value={perfil.email} onChange={actualizar(establecerPerfil)} required />
        </label>
        <button type="submit" className="primary-button">
          Guardar datos
        </button>
      </form>

      <div className="profile-security">
        <div>
          <strong>Contraseña</strong>
          <p className="muted">Te enviaremos un correo para restablecerla de forma segura.</p>
        </div>
        <button type="button" className="secondary-button" onClick={() => establecerRecuperacionAbierta(true)}>
          <KeyRound size={18} aria-hidden="true" />
          Cambiar contraseña
        </button>
      </div>

      {recuperacionAbierta && (
        <Modal titulo="Restablecer contraseña" alCerrar={() => establecerRecuperacionAbierta(false)} cierreDeshabilitado={recuperacionOcupada}>
          <RecuperacionContrasenia
            correoInicial={espectador.email}
            correoFijo
            etiquetaCancelar="Cancelar"
            alCambiarOcupado={establecerRecuperacionOcupada}
            alCancelar={() => establecerRecuperacionAbierta(false)}
            alCompletar={() => {
              establecerRecuperacionAbierta(false)
              establecerMensaje('Tu contraseña se restableció correctamente.')
            }}
          />
        </Modal>
      )}

      {correoVerificacion && (
        <Modal titulo="Confirmá tu nuevo correo" alCerrar={() => establecerCorreoVerificacion('')} cierreDeshabilitado={verificando}>
          <div className="simulated-mail simulated-mail--inbox">
            <div className="simulated-mail__heading">
              <Mail size={22} aria-hidden="true" />
              <div>
                <p className="eyebrow">Correo simulado</p>
                <strong>Verificá tu nueva dirección</strong>
              </div>
            </div>
            <p>Enviamos la confirmación a <strong>{correoVerificacion}</strong>.</p>
            <p>Confirmá que esta dirección te pertenece para volver a realizar compras.</p>
            {errorVerificacion && <div className="info-box info-box--error">{errorVerificacion}</div>}
            <button type="button" className="primary-button" disabled={verificando} onClick={confirmarNuevoCorreo}>
              {verificando ? 'Verificando…' : 'Confirmar nuevo correo'}
            </button>
            <small>Este correo es una simulación y no se envía fuera de la aplicación.</small>
          </div>
        </Modal>
      )}
    </section>
  )
}
