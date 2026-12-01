import { useCatalogo } from '../../context/ContextoCatalogo'
import { useCompra } from '../../context/ContextoCompra'
import ResumenPedido from './ResumenPedido'

export default function ResumenPago({
  soloCandy,
  soloMembresia,
  peliculaId,
  pelicula,
  funcion,
  membresia,
  cotizacionMembresia,
  totalEntradas,
  totalCandy,
  total,
}) {
  const { productos } = useCatalogo()
  const { borrador, limpiarConsumos } = useCompra()
  const sinFuncion = soloCandy || soloMembresia

  return (
    <ResumenPedido
      soloCandy={soloCandy}
      membresia={soloMembresia ? membresia : null}
      cotizacionMembresia={soloMembresia ? cotizacionMembresia : null}
      pelicula={pelicula}
      funcion={funcion}
      butacasRecibidas={borrador.selectedSeats}
      productosRecibidos={productos}
      consumos={borrador.consumos}
      alLimpiarCandy={limpiarConsumos}
      rutaEditarButacas={sinFuncion ? undefined : `/compra/${peliculaId}/butacas`}
      editarCandyEn={soloMembresia
        ? undefined
        : soloCandy
          ? '/candy'
          : `/compra/${peliculaId}/candy`}
      totalEntradas={totalEntradas}
      totalCandy={totalCandy}
      total={total}
    />
  )
}
