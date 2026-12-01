import { lazy } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import EstructuraSitio from '../components/layout/EstructuraSitio'
import PaginaCartelera from '../pages/PaginaCartelera'
import PaginaProvisional from '../pages/PaginaProvisional'
import PaginaAccesoCompra from '../pages/compra/PaginaAccesoCompra'

// Estas pantallas se descargan cuando se visitan, no al abrir la cartelera.
const PaginaNosotros = lazy(() => import('../pages/PaginaNosotros'))
const PaginaCandy = lazy(() => import('../pages/PaginaCandy'))
const PaginaClub = lazy(() => import('../pages/PaginaClub'))
const PaginaCuenta = lazy(() => import('../pages/PaginaCuenta'))
const PaginaLegal = lazy(() => import('../pages/PaginaLegal'))
const PaginaPelicula = lazy(() => import('../pages/PaginaPelicula'))
const PaginaPeliculas = lazy(() => import('../pages/PaginaPeliculas'))
const PaginaButacasCompra = lazy(() => import('../pages/compra/PaginaButacasCompra'))
const PaginaCandyCompra = lazy(() => import('../pages/compra/PaginaCandyCompra'))
const PaginaPagoCompra = lazy(() => import('../pages/compra/PaginaPagoCompra'))

function RedireccionCandyAnterior() {
  const { movieId: peliculaId } = useParams()
  return <Navigate to={`/compra/${peliculaId}/candy`} replace />
}

export default function RutasAplicacion() {
  return (
    <Routes>
      <Route element={<EstructuraSitio />}>
        <Route index element={<PaginaCartelera />} />
        <Route path="pelicula/:id" element={<PaginaPelicula />} />
        <Route path="catalogo" element={<PaginaPeliculas />} />
        <Route path="candy" element={<PaginaCandy />} />
        <Route path="candy/pago" element={<PaginaPagoCompra soloCandy />} />
        <Route path="club" element={<PaginaClub />} />
        <Route path="club/pago" element={<PaginaPagoCompra soloMembresia />} />
        <Route path="compra/:movieId/acceso" element={<PaginaAccesoCompra />} />
        <Route path="compra/:movieId/butacas" element={<PaginaButacasCompra />} />
        <Route path="compra/:movieId/candy" element={<PaginaCandyCompra />} />
        <Route path="compra/:movieId/pago" element={<PaginaPagoCompra />} />
        <Route path="cuenta" element={<PaginaCuenta />} />
        <Route path="privacidad" element={<PaginaLegal tipo="privacidad" />} />
        <Route path="normas" element={<PaginaLegal tipo="normas" />} />
        <Route path="nosotros" element={<PaginaNosotros />} />
        {/* Compatibilidad con enlaces guardados antes del cambio de nombre. */}
        <Route path="kiosco" element={<Navigate to="/candy" replace />} />
        <Route path="kiosco/pago" element={<Navigate to="/candy/pago" replace />} />
        <Route path="compra/:movieId/kiosco" element={<RedireccionCandyAnterior />} />
        <Route
          path="proximamente"
          element={
            <PaginaProvisional
              titulo="Próximamente"
              subtitulo="Los estrenos que vienen se revelan pronto en Noche Cine."
            />
          }
        />
        <Route
          path="experiencias"
          element={
            <PaginaProvisional
              titulo="Experiencias"
              subtitulo="Salas inmersivas, noches temáticas y eventos especiales."
            />
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
