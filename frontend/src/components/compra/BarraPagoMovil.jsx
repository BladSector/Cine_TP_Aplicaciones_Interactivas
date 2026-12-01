import { ChevronDown, ChevronUp } from 'lucide-react'
import { useId, useState } from 'react'
import { formatearImporte } from '../../utils/formato'

export default function BarraPagoMovil({ etiqueta, total, deshabilitado = false, alContinuar, detalles }) {
  const [abierto, establecerAbierto] = useState(false)
  const idDetalles = useId()

  return (
    <>
      {detalles && abierto && (
        <div id={idDetalles} className="mobile-checkout-drawer">
          {detalles}
        </div>
      )}
      <div className={`mobile-checkout-bar${abierto ? ' is-open' : ''}`} aria-label="Resumen de compra">
        <button
          type="button"
          className="mobile-checkout-bar__summary-toggle"
          aria-expanded={abierto}
          aria-controls={detalles ? idDetalles : undefined}
          disabled={!detalles}
          onClick={() => detalles && establecerAbierto((actual) => !actual)}
        >
          <span className="mobile-checkout-bar__total" aria-live="polite">
            <span>{etiqueta}</span>
            <strong>${formatearImporte(total)}</strong>
          </span>
          {detalles && (abierto
            ? <ChevronDown size={18} aria-hidden="true" />
            : <ChevronUp size={18} aria-hidden="true" />)}
        </button>
        <button
          type="button"
          className="primary-button"
          disabled={deshabilitado}
          onClick={alContinuar}
        >
          Continuar
        </button>
      </div>
    </>
  )
}
