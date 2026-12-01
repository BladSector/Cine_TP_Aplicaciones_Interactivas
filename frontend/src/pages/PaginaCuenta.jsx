import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { mensajeError } from '../api/cliente'
import Modal from '../components/common/Modal'
import PanelMembresia from '../components/cuenta/PanelMembresia'
import ListaMetodosPago from '../components/cuenta/ListaMetodosPago'
import ListaMisEntradas from '../components/cuenta/ListaMisEntradas'
import FormularioPerfil from '../components/cuenta/FormularioPerfil'
import FormularioIngreso from '../components/cuenta/auth/FormularioIngreso'
import FormularioRegistro from '../components/cuenta/auth/FormularioRegistro'
import RecuperacionContrasenia from '../components/cuenta/auth/RecuperacionContrasenia'
import { useSesion } from '../context/ContextoSesion'

const FORMULARIO_VACIO = {
  email: '',
  contrasenia: '',
  nombre: '',
  apellido: '',
  contraseniaConfirmacion: '',
}

export default function PaginaCuenta() {
  const {
    espectador,
    esEspectador,
    iniciarSesionEspectador,
    registrarEspectador,
    verificarCorreoEspectador,
    errorAutenticacion,
    establecerErrorAutenticacion,
  } = useSesion()
  const ubicacion = useLocation()
  const [modo, establecerModo] = useState('login')
  const [formulario, establecerFormulario] = useState(FORMULARIO_VACIO)
  const [enviando, establecerEnviando] = useState(false)
  const [aviso, establecerAviso] = useState('')
  const [mostrarVerificacion, establecerMostrarVerificacion] = useState(false)
  const [recuperacionAbierta, establecerRecuperacionAbierta] = useState(false)
  const [recuperacionOcupada, establecerRecuperacionOcupada] = useState(false)

  useEffect(() => {
    if (!ubicacion.hash) return
    const elemento = document.getElementById(ubicacion.hash.replace('#', ''))
    if (elemento) setTimeout(() => elemento.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
  }, [ubicacion])

  function actualizarFormulario(evento) {
    establecerFormulario((anterior) => ({ ...anterior, [evento.target.name]: evento.target.value }))
  }

  function cambiarModo(siguienteModo) {
    establecerModo(siguienteModo)
    establecerFormulario((anterior) => ({ ...FORMULARIO_VACIO, email: anterior.email }))
    establecerErrorAutenticacion('')
    establecerAviso('')
  }

  async function gestionarAcceso(evento) {
    evento.preventDefault()
    establecerEnviando(true)
    establecerErrorAutenticacion('')
    establecerAviso('')
    try {
      if (modo === 'login') {
        const cuentaIngresada = await iniciarSesionEspectador(formulario.email, formulario.contrasenia)
        if (!cuentaIngresada.emailVerificado) establecerMostrarVerificacion(true)
      } else {
        if (formulario.contrasenia !== formulario.contraseniaConfirmacion) {
          throw new Error('Las contraseñas no coinciden.')
        }
        await registrarEspectador(formulario)
        establecerMostrarVerificacion(true)
      }
      establecerFormulario(FORMULARIO_VACIO)
    } catch (error) {
      if (!errorAutenticacion) establecerErrorAutenticacion(mensajeError(error))
    } finally {
      establecerEnviando(false)
    }
  }

  async function verificarCorreo() {
    establecerEnviando(true)
    establecerErrorAutenticacion('')
    try {
      await verificarCorreoEspectador()
      establecerMostrarVerificacion(false)
      establecerAviso('Correo verificado correctamente. Ya podés realizar compras.')
    } catch (error) {
      establecerErrorAutenticacion(mensajeError(error))
    } finally {
      establecerEnviando(false)
    }
  }

  function completarRecuperacion(correo) {
    establecerRecuperacionAbierta(false)
    establecerFormulario({ ...FORMULARIO_VACIO, email: correo })
    establecerAviso('Contraseña actualizada. Ya podés iniciar sesión.')
    establecerModo('login')
  }

  if (!esEspectador) {
    return (
      <section className="account-gate">
        <p className="eyebrow">Mi cuenta</p>
        <h1>Tu cine, en un solo lugar</h1>
        <p className="muted">Ingresá para comprar, administrar tus tarjetas y consultar tus entradas.</p>
        <div className="auth-tabs">
          <button type="button" className={modo === 'login' ? 'is-active' : ''} onClick={() => cambiarModo('login')} disabled={enviando}>Iniciar sesión</button>
          <button type="button" className={modo === 'register' ? 'is-active' : ''} onClick={() => cambiarModo('register')} disabled={enviando}>Nueva cuenta</button>
        </div>
        {aviso && <div className="info-box">{aviso}</div>}
        {modo === 'login' ? (
          <FormularioIngreso
            formulario={formulario}
            error={errorAutenticacion}
            enviando={enviando}
            className="account-form"
            alCambiar={actualizarFormulario}
            alEnviar={gestionarAcceso}
            alOlvidarContrasenia={() => establecerRecuperacionAbierta(true)}
          />
        ) : (
          <FormularioRegistro
            formulario={formulario}
            error={errorAutenticacion}
            enviando={enviando}
            className="account-form"
            agruparCamposNombre
            alCambiar={actualizarFormulario}
            alEnviar={gestionarAcceso}
          />
        )}

        {recuperacionAbierta && (
          <Modal titulo="Recuperar contraseña" alCerrar={() => establecerRecuperacionAbierta(false)} cierreDeshabilitado={recuperacionOcupada}>
            <RecuperacionContrasenia
              correoInicial={formulario.email}
              alCancelar={() => establecerRecuperacionAbierta(false)}
              alCompletar={completarRecuperacion}
              alCambiarOcupado={establecerRecuperacionOcupada}
            />
          </Modal>
        )}
      </section>
    )
  }

  const seccionActiva = ubicacion.hash || '#entradas'
  return (
    <div className="account-page">
      <div className="account-header">
        <div>
          <p className="eyebrow">Mi cuenta</p>
          <h1>Hola, {espectador.nombre}</h1>
        </div>
      </div>

      {!espectador.emailVerificado && (
        <div className="verification-banner">
          <div><strong>Tu correo todavía no está verificado.</strong><p>Verificalo antes de realizar una compra.</p></div>
          <button type="button" className="primary-button" onClick={() => establecerMostrarVerificacion(true)}>Verificar ahora</button>
        </div>
      )}
      {aviso && <div className="info-box">{aviso}</div>}
      {seccionActiva === '#entradas' && <ListaMisEntradas key={espectador.id} />}
      {seccionActiva === '#membresia' && <PanelMembresia />}
      {seccionActiva === '#perfil' && <div className="account-grid account-grid--profile"><FormularioPerfil /></div>}
      {seccionActiva === '#pagos' && <div className="account-grid account-grid--wallet"><ListaMetodosPago /></div>}

      {mostrarVerificacion && (
        <Modal titulo="Confirmá tu correo" alCerrar={() => establecerMostrarVerificacion(false)} cierreDeshabilitado={enviando}>
          <div className="simulated-mail">
            <p className="eyebrow">Correo simulado</p>
            <strong>{espectador.email}</strong>
            <p>Confirmá que esta dirección te pertenece para habilitar tus compras.</p>
          </div>
          {errorAutenticacion && <div className="info-box info-box--error">{errorAutenticacion}</div>}
          <button type="button" className="primary-button" disabled={enviando} onClick={verificarCorreo}>
            {enviando ? 'Verificando…' : 'Confirmar correo'}
          </button>
        </Modal>
      )}
    </div>
  )
}
