import { useEffect, useRef, useState } from 'react'
import { api, mensajeError } from '../api/cliente'
import { usePagoMembresia } from './usePagoMembresia'
import { useSesion } from '../context/ContextoSesion'
import { useCatalogo } from '../context/ContextoCatalogo'
import { useCuenta } from '../context/ContextoCuenta'
import { useCompra } from '../context/ContextoCompra'
import { funcionComenzada, metodoPagoVencido } from '../utils/formato'
import { TARJETA_VACIA } from '../utils/pago'
import { crearClavePago, enviarIntentoPago, useIntentoPago } from './useIntentoPago'

export function usePago({ peliculaId, soloCandy, soloMembresia }) {
  const { espectador, esEspectador, actualizarEspectador } = useSesion()
  const { peliculas, funciones, productos, recargar, cargando: cargandoCatalogo } = useCatalogo()
  const { recargarTickets } = useCuenta()
  const {
    borrador,
    limpiarConsumos,
    reiniciar,
    errorReserva,
    segundosRestantes,
    pagoEnCurso,
    establecerPagoEnCurso,
  } = useCompra()

  const [aceptado, establecerAceptado] = useState(false)
  const [modoMetodo, establecerModoMetodo] = useState('saved')
  const [idMetodoSeleccionado, establecerIdMetodoSeleccionado] = useState('')
  const [guardarTarjetaNueva, establecerGuardarTarjetaNueva] = useState(false)
  const [tarjeta, establecerTarjeta] = useState(TARJETA_VACIA)
  const [cargando, establecerCargando] = useState(false)
  const [error, establecerError] = useState('')
  const [comprobante, establecerComprobante] = useState(null)
  const [suscripcionRecibida, establecerSuscripcionRecibida] = useState(null)
  const [intentoConfirmado, establecerIntentoConfirmado] = useState(null)
  const [importeEntradasCalculado, establecerImporteEntradasCalculado] = useState(null)
  const referenciaEnvio = useRef(false)
  const { intentoPendiente, guardarIntento, limpiarIntento } = useIntentoPago(espectador?.id)

  const pagoMembresia = usePagoMembresia({
    habilitado: soloMembresia,
    membresiaId: borrador.membershipId,
    esEspectador,
    alError: establecerError,
  })

  const funcion = funciones.find((elementoItem) => elementoItem.id === (
    intentoConfirmado ? intentoConfirmado.cuerpo.funcionId : borrador.functionId
  ))
  const pelicula = peliculas.find((elementoItem) => elementoItem.id === (
    intentoConfirmado ? funcion?.peliculaId : Number(peliculaId)
  ))
  const metodos = espectador?.metodosDePago || []
  const sinFuncion = soloCandy || soloMembresia

  useEffect(() => {
    const primerValido = metodos.find((metodo) => !metodoPagoVencido(metodo.fechaVencimiento))
    if (primerValido && !idMetodoSeleccionado) establecerIdMetodoSeleccionado(String(primerValido.id))
  }, [metodos, idMetodoSeleccionado])

  useEffect(() => {
    if (sinFuncion || !funcion || !espectador || borrador.selectedSeats.length === 0) return

    api.calcularPrecio(
      funcion.id,
      espectador.id,
      funcion.precioEntrada,
      borrador.selectedSeats.length,
    )
      .then((respuesta) => establecerImporteEntradasCalculado(respuesta.total))
      .catch(() => establecerImporteEntradasCalculado(null))
  }, [sinFuncion, funcion, espectador, borrador.selectedSeats.length])

  useEffect(() => {
    if (comprobante || suscripcionRecibida) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [comprobante, suscripcionRecibida])

  const cantidadItemsCandy = Object.values(borrador.consumos).reduce(
    (suma, cantidadSeleccionada) => suma + Number(cantidadSeleccionada),
    0,
  )

  const totalEntradas = sinFuncion || comprobante
    ? 0
    : importeEntradasCalculado ?? borrador.selectedSeats.length * Number(funcion?.precioEntrada || 0)

  const totalCandy = soloMembresia || comprobante
    ? 0
    : Object.entries(borrador.consumos).reduce((suma, [id, cantidadSeleccionada]) => {
        const producto = productos.find((elementoItem) => elementoItem.id === Number(id))
        return suma + (producto ? producto.precio * cantidadSeleccionada : 0)
      }, 0)

  const total = soloMembresia
    ? pagoMembresia.cotizacion?.importeAhora ?? 0
    : totalEntradas + totalCandy

  async function asegurarMetodoPago() {
    if (modoMetodo === 'saved' && idMetodoSeleccionado) {
      const metodo = metodos.find((elementoItem) => elementoItem.id === Number(idMetodoSeleccionado))
      if (!metodo || metodoPagoVencido(metodo.fechaVencimiento)) {
        throw new Error('El método de pago seleccionado no es válido o está vencido.')
      }
      return { id: Number(idMetodoSeleccionado), esNuevo: false }
    }

    if (!tarjeta.numero || !tarjeta.fechaVencimiento || !tarjeta.nombreTitular || !tarjeta.cvv) {
      throw new Error('Completá todos los datos de la tarjeta.')
    }
    if (metodoPagoVencido(tarjeta.fechaVencimiento)) {
      throw new Error('La tarjeta está vencida. Ingresá una fecha posterior a la actual.')
    }

    const creado = await api.crearMetodoPago({
      numero: tarjeta.numero.replace(/\s/g, ''),
      fechaVencimiento: tarjeta.fechaVencimiento,
      nombreTitular: tarjeta.nombreTitular,
      cvv: tarjeta.cvv,
    })
    return { id: creado.id, esNuevo: true }
  }

  async function pagar(evento) {
    evento.preventDefault()
    if (referenciaEnvio.current || pagoEnCurso || intentoPendiente) return

    if (!sinFuncion && funcionComenzada(funcion)) {
      establecerError('La función seleccionada ya comenzó. Elegí otro horario para continuar.')
      return
    }
    if (!aceptado) {
      establecerError('Debés aceptar la política de privacidad y las normas del cine.')
      return
    }
    if (!espectador.emailVerificado) {
      establecerError('Debés verificar tu correo antes de realizar la compra.')
      return
    }

    referenciaEnvio.current = true
    establecerPagoEnCurso(true)
    establecerCargando(true)
    establecerError('')
    let idMetodoPagoTemporal = null
    let intentoEnviado = false
    let resultado
    let intento

    try {
      const metodoPago = await asegurarMetodoPago()
      const metodoDePagoId = metodoPago.id
      const guardarMetodoPago = !metodoPago.esNuevo || soloMembresia || guardarTarjetaNueva
      if (metodoPago.esNuevo && !guardarMetodoPago) {
        idMetodoPagoTemporal = metodoDePagoId
      }

      const elementos = Object.entries(borrador.consumos)
        .map(([productoId, cantidad]) => ({
          productoId: Number(productoId),
          cantidad: Number(cantidad),
        }))
        .filter((elementoItem) => elementoItem.cantidad > 0)

      const cuerpo = soloMembresia
        ? {
            espectadorId: espectador.id,
            metodoDePagoId,
            membresiaId: pagoMembresia.membresia.id,
          }
        : soloCandy
          ? {
              espectadorId: espectador.id,
              metodoDePagoId,
              guardarMetodoPago,
              items: elementos,
            }
          : {
              espectadorId: espectador.id,
              metodoDePagoId,
              funcionId: funcion.id,
              butacasIds: borrador.selectedSeats.map((butacaItem) => butacaItem.id),
              guardarMetodoPago,
              items: elementos,
            }
      intento = {
        clave: crearClavePago(), cuerpo, metodoTemporal: idMetodoPagoTemporal,
        tipo: soloMembresia ? 'membresia' : soloCandy ? 'candy' : 'entrada',
      }
      guardarIntento(intento)
      intentoEnviado = true
      resultado = await enviarIntentoPago(intento)
    } catch (errorCapturado) {
      const rechazoConfirmado = errorCapturado.status >= 400 && errorCapturado.status < 500
      if (!intentoEnviado || rechazoConfirmado) {
        limpiarIntento()
        await descartarMetodoTemporal(idMetodoPagoTemporal)
      }
      establecerError(intentoEnviado && !rechazoConfirmado
        ? 'No pudimos recibir el resultado. Comprobá la compra antes de intentar un nuevo pago.'
        : mensajeError(errorCapturado))
    } finally {
      referenciaEnvio.current = false
      establecerPagoEnCurso(false)
      establecerCargando(false)
    }
    if (resultado) confirmarResultado(resultado, intento)
  }

  async function descartarMetodoTemporal(id) {
    if (!id) return
    try {
      await api.eliminarMetodoPago(id)
    } catch {
      // Una limpieza fallida no cambia el resultado de la compra.
    }
  }

  function confirmarResultado(resultado, intento) {
    establecerIntentoConfirmado(intento)
    limpiarIntento()
    if (intento.tipo === 'membresia') {
      establecerSuscripcionRecibida(resultado)
      window.dispatchEvent(new CustomEvent('filmzone:membresia', { detail: resultado }))
    } else {
      establecerComprobante(resultado)
      if (intento.tipo === 'candy') limpiarConsumos()
      else reiniciar()
    }
    // Las lecturas posteriores no pueden convertir un pago confirmado en un error de pago.
    void Promise.allSettled([recargar(), recargarTickets(), actualizarEspectador(espectador.id)])
  }

  async function comprobarPago() {
    if (referenciaEnvio.current || !intentoPendiente) return
    referenciaEnvio.current = true
    establecerPagoEnCurso(true)
    establecerCargando(true)
    establecerError('')
    try {
      if (intentoPendiente.tipo === 'membresia') {
        // Sin una clave persistida para suscripciones, solo consultamos: no repetimos el cobro.
        const actual = await api.obtenerMembresiaActual()
        if (actual && (actual.membresiaId === intentoPendiente.cuerpo.membresiaId
            || actual.membresiaProgramadaId === intentoPendiente.cuerpo.membresiaId)) {
          confirmarResultado(actual, intentoPendiente)
        } else {
          establecerError('Todavía no se confirmó el cambio. Revisá tu plan en el Club antes de realizar otro pago.')
        }
      } else {
        const resultado = await enviarIntentoPago(intentoPendiente)
        confirmarResultado(resultado, intentoPendiente)
      }
    } catch (errorCapturado) {
      if (errorCapturado.status >= 400 && errorCapturado.status < 500
          && ![401, 403, 429].includes(errorCapturado.status)) {
        limpiarIntento()
        await descartarMetodoTemporal(intentoPendiente.metodoTemporal)
      }
      establecerError(errorCapturado.status
        ? mensajeError(errorCapturado)
        : 'No pudimos conectar con el servidor. Volvé a comprobar la compra cuando se restablezca la conexión.')
    } finally {
      referenciaEnvio.current = false
      establecerPagoEnCurso(false)
      establecerCargando(false)
    }
  }

  return {
    espectador,
    esEspectador,
    borrador,
    pelicula,
    funcion,
    metodos,
    sinFuncion,
    cantidadItemsCandy,
    totalEntradas,
    totalCandy,
    total,
    aceptado,
    establecerAceptado,
    modoMetodo,
    establecerModoMetodo,
    idMetodoSeleccionado,
    establecerIdMetodoSeleccionado,
    guardarTarjetaNueva,
    establecerGuardarTarjetaNueva,
    tarjeta,
    establecerTarjeta,
    cargando,
    cargandoCatalogo,
    error,
    comprobante,
    suscripcionRecibida,
    errorReserva,
    segundosRestantes,
    pagar,
    intentoPendiente,
    comprobarPago,
    tipoCompraConfirmada: intentoConfirmado?.tipo,
    ...pagoMembresia,
  }
}
