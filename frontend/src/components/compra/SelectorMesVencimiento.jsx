import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

function obtenerAnio(valor, valorAlternativo) {
  const anio = Number(String(valor || '').split('-')[0])
  return Number.isFinite(anio) && anio > 0 ? anio : valorAlternativo
}

export default function SelectorMesVencimiento({ valor, minimo, alCambiar }) {
  const referenciaContenedor = useRef(null)
  const anioMinimo = obtenerAnio(minimo, new Date().getFullYear())
  const anioMaximo = anioMinimo + 20
  const [abierto, establecerAbierto] = useState(false)
  const [anioVisible, establecerAnioVisible] = useState(obtenerAnio(valor, anioMinimo))

  useEffect(() => {
    establecerAnioVisible(obtenerAnio(valor, anioMinimo))
  }, [valor, anioMinimo])

  useEffect(() => {
    function cerrarConClicExterno(evento) {
      if (referenciaContenedor.current && !referenciaContenedor.current.contains(evento.target)) establecerAbierto(false)
    }

    function cerrarConEscape(evento) {
      if (evento.key === 'Escape') establecerAbierto(false)
    }

    document.addEventListener('mousedown', cerrarConClicExterno)
    document.addEventListener('keydown', cerrarConEscape)
    return () => {
      document.removeEventListener('mousedown', cerrarConClicExterno)
      document.removeEventListener('keydown', cerrarConEscape)
    }
  }, [])

  const anioSeleccionado = obtenerAnio(valor, 0)
  const mesSeleccionado = Number(String(valor || '').split('-')[1])
  const etiqueta = anioSeleccionado && mesSeleccionado
    ? `${MESES[mesSeleccionado - 1]} ${anioSeleccionado}`
    : 'Seleccionar mes'

  return (
    <div className="expiry-picker" ref={referenciaContenedor}>
      <button
        type="button"
        className="expiry-picker__trigger"
        aria-expanded={abierto}
        aria-haspopup="dialog"
        onClick={() => establecerAbierto((actual) => !actual)}
      >
        <CalendarDays size={18} aria-hidden="true" />
        <span>{etiqueta}</span>
      </button>

      {abierto && (
        <div className="expiry-picker__popover" role="dialog" aria-label="Elegir vencimiento">
          <div className="expiry-picker__header">
            <button
              type="button"
              aria-label="Año anterior"
              disabled={anioVisible <= anioMinimo}
              onClick={() => establecerAnioVisible((anio) => anio - 1)}
            >
              <ChevronLeft size={18} />
            </button>
            <strong>{anioVisible}</strong>
            <button
              type="button"
              aria-label="Año siguiente"
              disabled={anioVisible >= anioMaximo}
              onClick={() => establecerAnioVisible((anio) => anio + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="expiry-picker__months">
            {MESES.map((mes, indice) => {
              const valorMes = `${anioVisible}-${String(indice + 1).padStart(2, '0')}`
              const vencido = valorMes < minimo
              const seleccionado = valorMes === valor
              return (
                <button
                  key={mes}
                  type="button"
                  className={seleccionado ? 'is-selected' : ''}
                  disabled={vencido}
                  onClick={() => {
                    alCambiar(valorMes)
                    establecerAbierto(false)
                  }}
                >
                  {mes.slice(0, 3)}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
