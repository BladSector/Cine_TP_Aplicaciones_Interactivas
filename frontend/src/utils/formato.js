export function formatearImporte(valor) {
  return Number(valor || 0).toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function formatearFechaCorta(valor) {
  if (!valor) return ''
  const fecha = new Date(`${valor}T00:00:00`)
  return fecha.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatearEtiquetaDia(valor) {
  if (!valor) return ''
  const fecha = new Date(`${valor}T00:00:00`)
  return fecha.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '').toUpperCase()
}

export function formatearNumeroDia(valor) {
  if (!valor) return ''
  return new Date(`${valor}T00:00:00`).getDate()
}

export function formatearDiaFuncion(valor) {
  const fecha = new Date(`${valor}T00:00:00`)
  const diaSemana = fecha.toLocaleDateString('es-AR', { weekday: 'long' })
  return `${diaSemana}, ${fecha.getDate()}/${fecha.getMonth() + 1}`
}

export function formatearMesAnio(valor) {
  if (!valor) return ''
  const fecha = new Date(`${valor}T00:00:00`)
  return fecha.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
}

export function horaCorta(valor) {
  if (!valor) return ''
  return String(valor).slice(0, 5)
}

export function valorHoy() {
  const ahora = new Date()
  const anio = ahora.getFullYear()
  const mes = String(ahora.getMonth() + 1).padStart(2, '0')
  const dia = String(ahora.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

export function sumarDias(base, dias) {
  const fecha = new Date(`${base}T00:00:00`)
  fecha.setDate(fecha.getDate() + dias)
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

export function formatearFormatoFuncion(formato) {
  if (formato === 'TRES_D') return '3D'
  if (formato === 'DOS_D') return '2D'
  return formato || ''
}

export function formatearIdioma(idioma) {
  if (idioma === 'ESPANIOL') return 'Doblada'
  if (idioma === 'SUBTITULADA') return 'Subtitulada'
  return idioma || ''
}

export function etiquetarTipoProducto(tipo) {
  const mapa = {
    POCHOCLOS: 'Pochoclos',
    BEBIDA: 'Bebidas',
    DULCE: 'Dulces',
    COMBO: 'Combos',
  }
  return mapa[tipo] || tipo
}

export function metodoPagoVencido(fechaVencimiento) {
  if (!fechaVencimiento) return true
  const [anio, mes] = String(fechaVencimiento).split('-').map(Number)
  if (!anio || !mes) return true
  const ahora = new Date()
  return anio < ahora.getFullYear() || (anio === ahora.getFullYear() && mes <= ahora.getMonth() + 1)
}

export function valorProximoMes() {
  const fecha = new Date()
  fecha.setDate(1)
  fecha.setMonth(fecha.getMonth() + 1)
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  return `${anio}-${mes}`
}

export function funcionComenzada(funcion, ahora = new Date()) {
  if (!funcion?.fecha || !funcion?.horario) return false
  const hora = String(funcion.horario).slice(0, 8).padEnd(8, ':00')
  const inicio = new Date(`${funcion.fecha}T${hora}`)
  return !Number.isNaN(inicio.getTime()) && inicio <= ahora
}

export function etiquetaButaca(butacaItem) {
  return butacaItem?.butacaNombre || `${butacaItem?.fila || ''}${butacaItem?.numero || ''}`
}

export function normalizarTexto(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}
