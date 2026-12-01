import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api/cliente'
import useReservaButacas from '../hooks/useReservaButacas'

const ContextoCompra = createContext(null)
const STORAGE_KEY = 'film-zone-purchase-draft'

const estadoInicial = {
  purchaseType: null,
  movieId: null,
  functionId: null,
  selectedSeats: [],
  consumos: {},
  candyVisitado: false,
  membershipId: null,
}

function cargarBorradorGuardado() {
  try {
    const guardado = sessionStorage.getItem(STORAGE_KEY)
    if (!guardado) return estadoInicial

    const analizado = JSON.parse(guardado)
    const {
      consumptions: consumosAnteriores,
      candyVisited: candyVisitadoAnterior,
      ...borradorGuardado
    } = analizado
    const consumos = analizado.consumos ?? consumosAnteriores

    return {
      ...estadoInicial,
      ...borradorGuardado,
      purchaseType: analizado.purchaseType === 'kiosco' ? 'candy' : analizado.purchaseType,
      selectedSeats: Array.isArray(analizado.selectedSeats) ? analizado.selectedSeats : [],
      consumos: consumos && typeof consumos === 'object' ? consumos : {},
      candyVisitado: analizado.candyVisitado ?? analizado.kioscoVisitado ?? candyVisitadoAnterior ?? false,
    }
  } catch {
    return estadoInicial
  }
}

export function ProveedorCompra({ children }) {
  const [borrador, establecerBorrador] = useState(cargarBorradorGuardado)
  const [pagoEnCurso, establecerPagoEnCurso] = useState(false)
  const [avisoReservaVencida, establecerAvisoReservaVencida] = useState(false)
  const {
    errorReserva,
    segundosRestantes,
    vencido,
  } = useReservaButacas(
    borrador.functionId,
    borrador.selectedSeats,
    borrador.purchaseType === 'movie' && borrador.selectedSeats.length > 0 && !pagoEnCurso,
  )

  const reiniciar = useCallback(() => {
    establecerBorrador(estadoInicial)
    establecerAvisoReservaVencida(false)
  }, [])

  useEffect(() => {
    if (borrador.purchaseType) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(borrador))
    else sessionStorage.removeItem(STORAGE_KEY)
  }, [borrador])

  const iniciarCompraPelicula = useCallback((peliculaId, funcionId) => {
    establecerBorrador((anterior) => ({
      ...estadoInicial,
      purchaseType: 'movie',
      movieId: peliculaId,
      functionId: funcionId,
      consumos: anterior.consumos,
    }))
  }, [])

  const iniciarCompraCandy = useCallback(() => {
    establecerBorrador((anterior) => ({
      ...estadoInicial,
      purchaseType: 'candy',
      consumos: anterior.consumos,
      candyVisitado: true,
    }))
  }, [])

  const iniciarMembresia = useCallback((membresiaId) => {
    establecerBorrador({
      ...estadoInicial,
      purchaseType: 'membership',
      membershipId: membresiaId,
    })
  }, [])

  const alternarButaca = useCallback((butaca) => {
    establecerBorrador((anterior) => {
      const existe = anterior.selectedSeats.some((butacaItem) => butacaItem.id === butaca.id)
      return {
        ...anterior,
        selectedSeats: existe
          ? anterior.selectedSeats.filter((butacaItem) => butacaItem.id !== butaca.id)
          : [...anterior.selectedSeats, butaca],
        candyVisitado: false,
      }
    })
  }, [])

  const actualizarConsumo = useCallback((productoId, cantidadSeleccionada) => {
    establecerBorrador((anterior) => {
      const siguiente = { ...anterior.consumos }
      if (cantidadSeleccionada > 0) siguiente[productoId] = cantidadSeleccionada
      else delete siguiente[productoId]
      return { ...anterior, consumos: siguiente }
    })
  }, [])

  const limpiarConsumos = useCallback(() => {
    establecerBorrador((anterior) => ({ ...anterior, consumos: {} }))
  }, [])

  const marcarCandyVisitado = useCallback(() => {
    establecerBorrador((anterior) => ({ ...anterior, candyVisitado: true }))
  }, [])

  const vencerReservaButacas = useCallback(() => {
    establecerBorrador((anterior) => ({
      ...anterior,
      selectedSeats: [],
      consumos: {},
      candyVisitado: false,
    }))
  }, [])

  useEffect(() => {
    if (pagoEnCurso || !vencido || borrador.selectedSeats.length === 0) return
    establecerAvisoReservaVencida(true)
    vencerReservaButacas()
  }, [borrador.selectedSeats.length, vencido, vencerReservaButacas, pagoEnCurso])

  const cancelarCompraActiva = useCallback(async () => {
    const funcionId = borrador.functionId
    const butacasSeleccionadas = [...borrador.selectedSeats]

    if (funcionId && butacasSeleccionadas.length > 0) {
      await Promise.allSettled(
        butacasSeleccionadas.map((butacaItem) => api.liberarReservaButaca(funcionId, butacaItem.id)),
      )
    }

    establecerBorrador(estadoInicial)
    establecerAvisoReservaVencida(false)
  }, [borrador.functionId, borrador.selectedSeats])

  const tieneCompraActiva = borrador.purchaseType === 'movie'
    && Boolean(borrador.movieId)
    && Boolean(borrador.functionId)
    && borrador.selectedSeats.length > 0

  const cantidadElementosCarrito = borrador.selectedSeats.length
    + Object.values(borrador.consumos).reduce((suma, cantidadSeleccionada) => suma + Number(cantidadSeleccionada), 0)

  const tieneCarritoCandy = borrador.purchaseType === 'candy'
    && Object.keys(borrador.consumos).length > 0

  const rutaContinuacion = tieneCompraActiva
    ? borrador.candyVisitado
      ? `/compra/${borrador.movieId}/pago`
      : `/compra/${borrador.movieId}/candy`
    : tieneCarritoCandy
      ? '/candy/pago'
      : null

  const valor = useMemo(
    () => ({
      borrador,
      reiniciar,
      iniciarCompraPelicula,
      iniciarCompraCandy,
      iniciarMembresia,
      alternarButaca,
      actualizarConsumo,
      limpiarConsumos,
      marcarCandyVisitado,
      vencerReservaButacas,
      cancelarCompraActiva,
      tieneCompraActiva,
      tieneCarritoCandy,
      cantidadElementosCarrito,
      rutaContinuacion,
      errorReserva,
      segundosRestantes,
      pagoEnCurso,
      establecerPagoEnCurso,
      avisoReservaVencida,
      cerrarAvisoReservaVencida: () => establecerAvisoReservaVencida(false),
    }),
    [
      borrador,
      reiniciar,
      iniciarCompraPelicula,
      iniciarCompraCandy,
      iniciarMembresia,
      alternarButaca,
      actualizarConsumo,
      limpiarConsumos,
      marcarCandyVisitado,
      vencerReservaButacas,
      cancelarCompraActiva,
      tieneCompraActiva,
      tieneCarritoCandy,
      cantidadElementosCarrito,
      rutaContinuacion,
      errorReserva,
      segundosRestantes,
      pagoEnCurso,
      avisoReservaVencida,
    ],
  )

  return <ContextoCompra.Provider value={valor}>{children}</ContextoCompra.Provider>
}

export function useCompra() {
  const contexto = useContext(ContextoCompra)
  if (!contexto) throw new Error('useCompra debe usarse dentro de ProveedorCompra')
  return contexto
}
