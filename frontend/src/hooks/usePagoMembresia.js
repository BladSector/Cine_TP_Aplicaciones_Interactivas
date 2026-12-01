import { useEffect, useState } from 'react'
import { api, mensajeError } from '../api/cliente'

export function usePagoMembresia({ habilitado, membresiaId, esEspectador, alError }) {
  const [membresias, establecerMembresias] = useState([])
  const [cargandoMembresias, establecerCargandoMembresias] = useState(habilitado)
  const [planActual, establecerPlanActual] = useState(null)
  const [cotizacion, establecerCotizacion] = useState(null)
  const [cargandoCotizacion, establecerCargandoCotizacion] = useState(habilitado)

  useEffect(() => {
    if (!habilitado) return undefined
    let cancelado = false

    establecerCargandoMembresias(true)
    api.obtenerMembresias()
      .then((datos) => {
        if (!cancelado) establecerMembresias(datos || [])
      })
      .catch(() => {
        if (!cancelado) establecerMembresias([])
      })
      .finally(() => {
        if (!cancelado) establecerCargandoMembresias(false)
      })

    return () => {
      cancelado = true
    }
  }, [habilitado])

  useEffect(() => {
    if (!habilitado || !membresiaId || !esEspectador) return undefined
    let cancelado = false

    establecerCargandoCotizacion(true)
    alError('')
    api.cotizarMembresia(membresiaId)
      .then((datos) => {
        if (!cancelado) establecerCotizacion(datos)
      })
      .catch((error) => {
        if (!cancelado) alError(mensajeError(error))
      })
      .finally(() => {
        if (!cancelado) establecerCargandoCotizacion(false)
      })

    return () => {
      cancelado = true
    }
  }, [habilitado, esEspectador, membresiaId, alError])

  useEffect(() => {
    if (!habilitado) return undefined
    let cancelado = false

    api.obtenerMembresiaActual()
      .then((datos) => {
        if (!cancelado) establecerPlanActual(datos)
      })
      .catch(() => {
        if (!cancelado) establecerPlanActual(null)
      })

    return () => {
      cancelado = true
    }
  }, [habilitado])

  const membresia = membresias.find((elementoItem) => elementoItem.id === Number(membresiaId))
  const esDiferenciaInmediata = cotizacion?.tipo === 'MEJORA_INMEDIATA_DIFERENCIA'
  const esPrecioCompletoInmediato = cotizacion?.tipo === 'MEJORA_INMEDIATA_COMPLETA'

  return {
    membresia,
    cargandoMembresias,
    planActual,
    cotizacion,
    cargandoCotizacion,
    esDiferenciaInmediata,
    esPrecioCompletoInmediato,
    esMejoraInmediata: esDiferenciaInmediata || esPrecioCompletoInmediato,
    esCambioProgramado: cotizacion?.tipo === 'CAMBIO_PROGRAMADO',
  }
}
