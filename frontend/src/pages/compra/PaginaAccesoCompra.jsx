import { Navigate, useParams } from 'react-router-dom'

export default function PaginaAccesoCompra() {
  const { movieId: peliculaId } = useParams()
  return <Navigate to={`/pelicula/${peliculaId}`} replace state={{ openPurchaseAuth: true }} />
}
