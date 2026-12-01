import { useEffect, useMemo, useState } from 'react'
import { api, mensajeError } from '../api/cliente'

export default function useReservaButacas(funcionId, butacasSeleccionadas, habilitado = true) {
  const [errorReserva, establecerErrorReserva] = useState('')
  const [venceEn, establecerVenceEn] = useState(null)
  const [horaActual, establecerHoraActual] = useState(Date.now())
  const [vencido, establecerVencido] = useState(false)
  const idsButacas = butacasSeleccionadas.map((butacaItem) => butacaItem.id).sort((a, b) => a - b).join(',')

  useEffect(() => {
    if (!habilitado || !funcionId || !idsButacas) {
      establecerErrorReserva('')
      establecerVenceEn(null)
      establecerVencido(false)
      return undefined
    }

    let activo = true
    const ids = idsButacas.split(',').map(Number)

    async function comprobarReservas() {
      try {
        const reservas = await api.obtenerReservasButacas(funcionId)
        if (!activo) return

        const reservasPropias = (reservas || []).filter(
          (reserva) => reserva.propia && ids.includes(reserva.butacaId),
        )
        if (reservasPropias.length !== ids.length) {
          establecerVencido(true)
          establecerErrorReserva('La reserva de tus butacas venció.')
          return
        }

        const vencimientos = reservasPropias
          .map((reserva) => new Date(reserva.venceEn).getTime())
          .filter(Number.isFinite)
        if (vencimientos.length !== ids.length) {
          throw new Error('No se pudo obtener el vencimiento de la reserva.')
        }

        establecerVenceEn(Math.min(...vencimientos))
        establecerHoraActual(Date.now())
        establecerVencido(false)
        establecerErrorReserva('')
      } catch (error) {
        if (activo) establecerErrorReserva(mensajeError(error))
      }
    }

    comprobarReservas()
    const temporizador = window.setInterval(comprobarReservas, 5_000)
    return () => {
      activo = false
      window.clearInterval(temporizador)
    }
  }, [habilitado, funcionId, idsButacas])

  useEffect(() => {
    if (!habilitado || venceEn === null || vencido) return undefined

    const temporizador = window.setInterval(() => {
      const ahora = Date.now()
      establecerHoraActual(ahora)
      if (ahora >= venceEn) establecerVencido(true)
    }, 1_000)
    return () => window.clearInterval(temporizador)
  }, [habilitado, venceEn, vencido])

  const segundosRestantes = useMemo(() => {
    if (venceEn === null) return null
    return Math.max(0, Math.ceil((venceEn - horaActual) / 1_000))
  }, [horaActual, venceEn])

  return {
    errorReserva,
    segundosRestantes,
    vencido,
  }
}
