import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api, mensajeError } from '../api/cliente'
import { useSesion } from './ContextoSesion'

const ContextoCuenta = createContext(null)

export function ProveedorCuenta({ children }) {
  const { espectador } = useSesion()
  const propietarioId = espectador?.id ?? null
  const [historial, establecerHistorial] = useState({ propietarioId: null, comprobantes: [], cargando: false, error: '' })
  const referenciaSolicitud = useRef({ version: 0, controlador: null })

  const recargarTickets = useCallback(async () => {
    const solicitud = referenciaSolicitud.current
    solicitud.controlador?.abort()
    const version = ++solicitud.version
    if (!propietarioId) {
      establecerHistorial({ propietarioId: null, comprobantes: [], cargando: false, error: '' })
      return
    }

    const controlador = new AbortController()
    solicitud.controlador = controlador
    establecerHistorial((anterior) => ({
      propietarioId,
      comprobantes: anterior.propietarioId === propietarioId ? anterior.comprobantes : [],
      cargando: true,
      error: '',
    }))
    try {
      const comprobantes = await api.obtenerTickets({ signal: controlador.signal })
      if (solicitud.version === version) {
        establecerHistorial({ propietarioId, comprobantes: comprobantes || [], cargando: false, error: '' })
      }
    } catch (error) {
      if (solicitud.version === version && error.name !== 'AbortError') {
        establecerHistorial({ propietarioId, comprobantes: [], cargando: false, error: mensajeError(error) })
      }
    }
  }, [propietarioId])

  useEffect(() => {
    recargarTickets()
    return () => {
      referenciaSolicitud.current.version += 1
      referenciaSolicitud.current.controlador?.abort()
    }
  }, [recargarTickets])

  // Oculta la cuenta anterior incluso antes de ejecutar el efecto de recarga.
  const valor = useMemo(() => ({
    comprobantes: historial.propietarioId === propietarioId ? historial.comprobantes : [],
    cargando: Boolean(propietarioId) && (historial.propietarioId !== propietarioId || historial.cargando),
    error: historial.propietarioId === propietarioId ? historial.error : '',
    recargarTickets,
  }), [historial, propietarioId, recargarTickets])

  return <ContextoCuenta.Provider value={valor}>{children}</ContextoCuenta.Provider>
}

export function useCuenta() {
  const contexto = useContext(ContextoCuenta)
  if (!contexto) throw new Error('useCuenta debe usarse dentro de ProveedorCuenta')
  return contexto
}
