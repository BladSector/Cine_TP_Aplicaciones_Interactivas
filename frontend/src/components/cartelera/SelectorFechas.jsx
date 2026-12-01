import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { sumarDias, formatearEtiquetaDia, formatearNumeroDia, formatearMesAnio, valorHoy } from '../../utils/formato'

export default function SelectorFechas({ fechaSeleccionada, alCambiar, dias = 14 }) {
  const hoy = valorHoy()
  const fechas = Array.from({ length: dias }, (_, indice) => sumarDias(hoy, indice))
  const referenciaLista = useRef(null)
  const referenciaArrastre = useRef(null)
  const referenciaSuprimirClic = useRef(false)
  const [arrastrando, establecerArrastrando] = useState(false)
  const [extremos, establecerExtremos] = useState({ inicio: true, end: true })

  useEffect(() => {
    const lista = referenciaLista.current
    const actualizarExtremos = () => establecerExtremos({
      inicio: lista.scrollLeft <= 1,
      end: lista.scrollLeft + lista.clientWidth >= lista.scrollWidth - 1,
    })
    const observador = new ResizeObserver(actualizarExtremos)
    observador.observe(lista)
    lista.addEventListener('scroll', actualizarExtremos, { passive: true })
    actualizarExtremos()
    return () => {
      observador.disconnect()
      lista.removeEventListener('scroll', actualizarExtremos)
    }
  }, [dias])

  function desplazarFechas(direccion) {
    const lista = referenciaLista.current
    lista.scrollBy({
      left: direccion * lista.clientWidth * 0.75,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
  }

  function iniciarArrastre(evento) {
    referenciaSuprimirClic.current = false
    if (evento.pointerType !== 'mouse' || evento.button !== 0) return
    referenciaArrastre.current = { pointerId: evento.pointerId, x: evento.clientX, scrollLeft: evento.currentTarget.scrollLeft }
  }

  function moverArrastre(evento) {
    const arrastre = referenciaArrastre.current
    if (!arrastre || arrastre.pointerId !== evento.pointerId) return
    const distancia = evento.clientX - arrastre.x
    if (!referenciaSuprimirClic.current && Math.abs(distancia) < 6) return
    // Capture only after a drag: a normal click must still select the day.
    referenciaSuprimirClic.current = true
    evento.currentTarget.setPointerCapture(evento.pointerId)
    establecerArrastrando(true)
    evento.currentTarget.scrollLeft = arrastre.scrollLeft - distancia
    evento.preventDefault()
  }

  function finalizarArrastre(evento) {
    referenciaArrastre.current = null
    establecerArrastrando(false)
    if (evento.currentTarget.hasPointerCapture(evento.pointerId)) {
      evento.currentTarget.releasePointerCapture(evento.pointerId)
    }
  }

  return (
    <section className="date-strip" aria-label="Elegí el día">
      <div className="date-strip__heading">
        <p className="eyebrow">Elegí el día</p>
        <h2>{formatearMesAnio(fechaSeleccionada || hoy)}</h2>
      </div>
      <div className="date-strip__navigation">
        <button
          type="button"
          className="date-strip__arrow"
          aria-label="Ver días anteriores"
          title="Ver días anteriores"
          disabled={extremos.inicio}
          onClick={() => desplazarFechas(-1)}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div
          ref={referenciaLista}
          className={`date-strip__list ${arrastrando ? 'is-dragging' : ''}`}
          onPointerDown={iniciarArrastre}
          onPointerMove={moverArrastre}
          onPointerUp={finalizarArrastre}
          onPointerCancel={finalizarArrastre}
          onLostPointerCapture={finalizarArrastre}
          onPointerLeave={(evento) => {
            if (!evento.currentTarget.hasPointerCapture(evento.pointerId)) finalizarArrastre(evento)
          }}
          onClickCapture={(evento) => {
            if (referenciaSuprimirClic.current && evento.detail !== 0) {
              evento.preventDefault()
              evento.stopPropagation()
            }
          }}
        >
          {fechas.map((fecha, indice) => {
            const activo = fecha === fechaSeleccionada
            return (
              <button
                key={fecha}
                type="button"
                className={`date-chip ${activo ? 'is-active' : ''}`}
                aria-pressed={activo}
                onClick={() => alCambiar(fecha)}
              >
                <span className="date-chip__day">{indice === 0 ? 'HOY' : formatearEtiquetaDia(fecha)}</span>
                <span className="date-chip__num">{formatearNumeroDia(fecha)}</span>
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className="date-strip__arrow"
          aria-label="Ver días siguientes"
          title="Ver días siguientes"
          disabled={extremos.end}
          onClick={() => desplazarFechas(1)}
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
