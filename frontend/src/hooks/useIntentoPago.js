import { useState } from 'react'
import { api } from '../api/cliente'

const PREFIJO = 'film-zone-payment-attempt-'

function cargarIntento(espectadorId) {
  if (!espectadorId) return null
  try {
    const intento = JSON.parse(sessionStorage.getItem(PREFIJO + espectadorId))
    return intento?.cuerpo?.espectadorId === espectadorId && intento.clave ? intento : null
  } catch {
    return null
  }
}

export function crearClavePago() {
  // getRandomValues tambien funciona en el acceso por IP local desde el celular.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, (valor) => valor.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export async function enviarIntentoPago(intento) {
  if (intento.tipo === 'membresia') return api.comprarMembresia(intento.cuerpo)
  if (intento.tipo === 'candy') return api.comprarCandy(intento.cuerpo, intento.clave)
  return api.comprar(intento.cuerpo, intento.clave)
}

export function useIntentoPago(espectadorId) {
  const [estado, establecerEstado] = useState(() => ({
    espectadorId, pendiente: cargarIntento(espectadorId),
  }))
  const pendiente = estado.espectadorId === espectadorId
    ? estado.pendiente
    : cargarIntento(espectadorId)

  function guardarIntento(intento) {
    // Solo IDs y cantidades: nunca numero de tarjeta, vencimiento ni CVV.
    sessionStorage.setItem(PREFIJO + espectadorId, JSON.stringify(intento))
    establecerEstado({ espectadorId, pendiente: intento })
  }

  function limpiarIntento() {
    try {
      sessionStorage.removeItem(PREFIJO + espectadorId)
    } catch {
      // Si el navegador bloquea el almacenamiento, la confirmacion sigue siendo valida.
    }
    establecerEstado({ espectadorId, pendiente: null })
  }

  return { intentoPendiente: pendiente, guardarIntento, limpiarIntento }
}
