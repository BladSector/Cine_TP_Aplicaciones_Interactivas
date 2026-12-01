export const TARJETA_VACIA = {
  numero: '',
  fechaVencimiento: '',
  nombreTitular: '',
  cvv: '',
}

export function formatearNumeroTarjeta(valor) {
  return valor
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim()
}

export function formatearVencimiento(valor) {
  if (!valor || !valor.includes('-')) return 'MM/AA'
  const [anio, mes] = valor.split('-')
  return `${mes}/${anio.slice(-2)}`
}

export function numeroVistaPreviaTarjeta(valor) {
  if (!valor) return '•••• •••• •••• ••••'
  return formatearNumeroTarjeta(valor).padEnd(19, '•')
}
