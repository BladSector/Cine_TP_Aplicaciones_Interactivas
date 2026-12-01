import { useCallback, useLayoutEffect, useRef } from 'react'

// Solo el dialogo superior captura el teclado cuando hay ventanas anidadas.
const dialogos = []
let desbordamientoAnterior = ''
const SELECTOR_ENFOCABLES = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

function obtenerControles(panel) {
  return [...panel.querySelectorAll(SELECTOR_ENFOCABLES)].filter((elemento) => elemento.getClientRects().length > 0)
}

export default function useDialogo({ abierto = true, alCerrar, cierreDeshabilitado = false }) {
  const referenciaDialogo = useRef(null)
  const referenciaOpciones = useRef({ alCerrar, cierreDeshabilitado })
  const referenciaElementoApertura = useRef(null)
  const referenciaEstabaAbierto = useRef(false)
  referenciaOpciones.current = { alCerrar, cierreDeshabilitado }
  if (abierto && !referenciaEstabaAbierto.current) referenciaElementoApertura.current = document.activeElement
  referenciaEstabaAbierto.current = abierto

  const solicitarCierre = useCallback(() => {
    if (!referenciaOpciones.current.cierreDeshabilitado) referenciaOpciones.current.alCerrar()
  }, [])

  useLayoutEffect(() => {
    if (!abierto) return undefined
    const panel = referenciaDialogo.current
    const identificador = Symbol('dialog')
    if (!dialogos.length) {
      desbordamientoAnterior = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    dialogos.push(identificador)
    const esSuperior = () => dialogos.at(-1) === identificador
    const enfocarPrimero = () => (obtenerControles(panel)[0] || panel).focus({ preventScroll: true })

    function gestionarTecla(evento) {
      if (!esSuperior()) return
      if (evento.key === 'Escape') {
        evento.preventDefault()
        evento.stopImmediatePropagation()
        solicitarCierre()
      } else if (evento.key === 'Tab') {
        const elementos = obtenerControles(panel)
        const indice = elementos.indexOf(document.activeElement)
        if (!elementos.length || (evento.shiftKey ? indice <= 0 : indice === elementos.length - 1 || indice < 0)) {
          evento.preventDefault()
          const destino = evento.shiftKey ? elementos.at(-1) || panel : elementos[0] || panel
          destino.focus({ preventScroll: true })
        }
      }
    }

    function gestionarFoco(evento) {
      if (esSuperior() && !panel.contains(evento.target)) enfocarPrimero()
    }

    if (!panel.contains(document.activeElement)) enfocarPrimero()
    document.addEventListener('keydown', gestionarTecla, true)
    document.addEventListener('focusin', gestionarFoco)
    return () => {
      document.removeEventListener('keydown', gestionarTecla, true)
      document.removeEventListener('focusin', gestionarFoco)
      const eraSuperior = esSuperior()
      dialogos.splice(dialogos.indexOf(identificador), 1)
      if (!dialogos.length) document.body.style.overflow = desbordamientoAnterior
      if (eraSuperior && referenciaElementoApertura.current?.isConnected) referenciaElementoApertura.current.focus({ preventScroll: true })
    }
  }, [abierto, solicitarCierre])

  return { referenciaDialogo, solicitarCierre }
}
