import Confetti from 'react-confetti'
import { useWindowSize } from 'react-use'
import './CompraExitosaPage.css'

function dibujarPochoclo(contexto) {
  contexto.font = '35px Arial'
  contexto.fillText('🍿', 0, 0)
}

export default function PaginaCompraExitosa({ children }) {
  const { width: ancho, height: alto } = useWindowSize()

  return (
    <div className="purchase-page compra-exitosa-page">
      <Confetti
        className="compra-exitosa-page__confetti"
        width={ancho}
        height={alto}
        numberOfPieces={30}
        recycle={false}
        gravity={0.7}
        drawShape={dibujarPochoclo}
      />

      <section className="mensaje-exito">
        {children}
      </section>
    </div>
  )
}
