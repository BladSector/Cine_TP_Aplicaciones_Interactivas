import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api, mensajeError } from '../api/cliente'

const ContextoSesion = createContext(null)
const SPECTATOR_KEY = 'noche-cine-spectator-id'

export function ProveedorSesion({ children }) {
  const [espectador, establecerEspectador] = useState(null)
  const [cargando, establecerCargando] = useState(true)
  const [errorAutenticacion, establecerErrorAutenticacion] = useState('')
  const versionActualizacion = useRef(0)

  const actualizarEspectador = useCallback(async (id) => {
    const version = ++versionActualizacion.current
    const datos = await api.obtenerEspectador(id)
    if (version === versionActualizacion.current) {
      establecerEspectador(datos)
      localStorage.setItem(SPECTATOR_KEY, String(datos.id))
    }
    return datos
  }, [])

  useEffect(() => {
    // StrictMode puede iniciar otra restauracion antes de que termine la anterior.
    let activo = true
    async function restaurarSesion() {
      establecerCargando(true)
      try {
        const idGuardado = localStorage.getItem(SPECTATOR_KEY)

        if (idGuardado) {
          await actualizarEspectador(Number(idGuardado))
        }
      } catch {
        if (activo) {
          localStorage.removeItem(SPECTATOR_KEY)
          establecerEspectador(null)
        }
      } finally {
        if (activo) establecerCargando(false)
      }
    }

    restaurarSesion()
    return () => {
      activo = false
      versionActualizacion.current += 1
    }
  }, [actualizarEspectador])

  const iniciarSesionEspectador = useCallback(async (correo, contrasenia) => {
    establecerErrorAutenticacion('')
    try {
      const datos = await api.iniciarSesionEspectador({ email: correo, contrasenia })
      return await actualizarEspectador(datos.id)
    } catch (error) {
      establecerErrorAutenticacion(mensajeError(error))
      throw error
    }
  }, [actualizarEspectador])

  const registrarEspectador = useCallback(async (datosSolicitud) => {
    establecerErrorAutenticacion('')
    try {
      const datos = await api.registrarEspectador(datosSolicitud)
      return await actualizarEspectador(datos.id)
    } catch (error) {
      establecerErrorAutenticacion(mensajeError(error))
      throw error
    }
  }, [actualizarEspectador])

  const verificarCorreoEspectador = useCallback(async () => {
    if (!espectador?.id) throw new Error('No hay una cuenta para verificar.')
    establecerErrorAutenticacion('')
    try {
      await api.verificarCorreo(espectador.id)
      return await actualizarEspectador(espectador.id)
    } catch (error) {
      establecerErrorAutenticacion(mensajeError(error))
      throw error
    }
  }, [espectador, actualizarEspectador])

  const cerrarSesion = useCallback(async () => {
    versionActualizacion.current += 1
    establecerEspectador(null)
    localStorage.removeItem(SPECTATOR_KEY)
    try {
      await api.cerrarSesion()
    } catch {
      // Sesión ya cerrada
    }
  }, [])

  const valor = useMemo(
    () => ({
      espectador,
      cargando,
      errorAutenticacion,
      establecerErrorAutenticacion,
      actualizarEspectador,
      iniciarSesionEspectador,
      registrarEspectador,
      verificarCorreoEspectador,
      logout: cerrarSesion,
      esEspectador: Boolean(espectador),
    }),
    [
      espectador,
      cargando,
      errorAutenticacion,
      actualizarEspectador,
      iniciarSesionEspectador,
      registrarEspectador,
      verificarCorreoEspectador,
      cerrarSesion,
    ],
  )

  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>
}

export function useSesion() {
  const contexto = useContext(ContextoSesion)
  if (!contexto) throw new Error('useSesion debe usarse dentro de ProveedorSesion')
  return contexto
}
