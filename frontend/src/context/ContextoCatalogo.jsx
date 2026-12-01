import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api, mensajeError } from '../api/cliente'

const ContextoCatalogo = createContext(null)

export function ProveedorCatalogo({ children }) {
  const [categorias, establecerCategorias] = useState([])
  const [peliculas, establecerPeliculas] = useState([])
  const [funciones, establecerFunciones] = useState([])
  const [salas, establecerSalas] = useState([])
  const [butacas, establecerButacas] = useState([])
  const [productos, establecerProductos] = useState([])
  const [cargando, establecerCargando] = useState(true)
  const [error, establecerError] = useState('')
  const versionSolicitud = useRef(0)

  const recargar = useCallback(async () => {
    const version = ++versionSolicitud.current
    establecerError('')
    establecerCargando(true)
    try {
      const [
        datosCategorias,
        datosPeliculas,
        datosFunciones,
        datosSalas,
        datosButacas,
        datosProductos,
      ] = await Promise.all([
        api.obtenerCategorias(),
        api.obtenerPeliculas(),
        api.obtenerFunciones(),
        api.obtenerSalas(),
        api.obtenerButacas(),
        api.obtenerProductos(),
      ])

      if (version !== versionSolicitud.current) return
      establecerCategorias(datosCategorias || [])
      establecerPeliculas(datosPeliculas || [])
      establecerFunciones(datosFunciones || [])
      establecerSalas(datosSalas || [])
      establecerButacas(datosButacas || [])
      establecerProductos(datosProductos || [])
    } catch (errorCapturado) {
      if (version === versionSolicitud.current) establecerError(mensajeError(errorCapturado))
    } finally {
      if (version === versionSolicitud.current) establecerCargando(false)
    }
  }, [])

  useEffect(() => {
    recargar()
    return () => { versionSolicitud.current += 1 }
  }, [recargar])

  const valor = useMemo(
    () => ({
      categorias,
      peliculas,
      funciones,
      salas,
      butacas,
      productos,
      cargando,
      error,
      recargar,
    }),
    [
      categorias,
      peliculas,
      funciones,
      salas,
      butacas,
      productos,
      cargando,
      error,
      recargar,
    ],
  )

  return <ContextoCatalogo.Provider value={valor}>{children}</ContextoCatalogo.Provider>
}

export function useCatalogo() {
  const contexto = useContext(ContextoCatalogo)
  if (!contexto) throw new Error('useCatalogo debe usarse dentro de ProveedorCatalogo')
  return contexto
}
