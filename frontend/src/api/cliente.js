async function solicitar(url, opciones = {}) {
  const configuracion = {
    method: opciones.method || 'GET',
    credentials: 'include',
    signal: opciones.signal,
    headers: { ...opciones.headers },
  }

  if (opciones.body !== undefined) {
    configuracion.headers['Content-Type'] = 'application/json'
    configuracion.body = JSON.stringify(opciones.body)
  }

  const respuesta = await fetch(url, configuracion)
  const tipoContenido = respuesta.headers.get('content-type') || ''
  const textoCrudo = await respuesta.text()
  const datos = textoCrudo
    ? tipoContenido.includes('application/json')
      ? JSON.parse(textoCrudo)
      : textoCrudo
    : null

  if (!respuesta.ok) {
    const mensaje =
      typeof datos === 'object' && datos !== null
        ? datos.message || datos.error || JSON.stringify(datos)
        : String(datos || 'Error de servidor')
    const error = new Error(mensaje)
    error.status = respuesta.status
    error.data = datos
    throw error
  }

  return datos === '' ? null : datos
}

async function descargar(url) {
  const respuesta = await fetch(url, { credentials: 'include' })
  if (!respuesta.ok) {
    const tipoContenido = respuesta.headers.get('content-type') || ''
    const datos = tipoContenido.includes('application/json')
      ? await respuesta.json()
      : await respuesta.text()
    const mensaje =
      typeof datos === 'object' && datos !== null
        ? datos.message || datos.error || JSON.stringify(datos)
        : String(datos || 'No se pudo descargar el archivo')
    throw new Error(mensaje)
  }
  return respuesta.blob()
}

export const api = {
  obtenerCategorias: () => solicitar('/categorias'),
  obtenerPeliculas: () => solicitar('/peliculas'),
  obtenerFunciones: () => solicitar('/funciones'),
  obtenerButacasOcupadas: (id) => solicitar(`/funciones/${id}/butacas-ocupadas`),
  obtenerSalas: () => solicitar('/salas'),
  obtenerButacas: () => solicitar('/butacas'),
  obtenerReservasButacas: (funcionId) => solicitar(`/reservas-butacas/funciones/${funcionId}`),
  reservarButaca: (funcionId, butacaId) =>
    solicitar('/reservas-butacas', { method: 'POST', body: { funcionId, butacaId } }),
  liberarReservaButaca: (funcionId, butacaId) =>
    solicitar(`/reservas-butacas/funciones/${funcionId}/butacas/${butacaId}`, {
      method: 'DELETE',
    }),
  obtenerProductos: () => solicitar('/productos-confiteria'),
  obtenerMembresias: () => solicitar('/membresias'),
  obtenerMembresiaActual: () => solicitar('/membresias/actual'),
  cotizarMembresia: (id) => solicitar(`/membresias/${id}/cotizacion`),
  darDeBajaMembresia: () => solicitar('/membresias/actual', { method: 'DELETE' }),
  comprarMembresia: (cuerpo) => solicitar('/compras/membresia', { method: 'POST', body: cuerpo }),
  obtenerTickets: (opciones) => solicitar('/tickets', opciones),
  obtenerTicketPdf: (id) => descargar(`/tickets/${id}/pdf`),
  cancelarCompra: (id) => solicitar(`/tickets/${id}/cancelar-compra`, { method: 'PUT' }),
  comprar: (cuerpo, clave) => solicitar('/compras', {
    method: 'POST', body: cuerpo, headers: clave ? { 'Idempotency-Key': clave } : {},
  }),
  comprarCandy: (cuerpo, clave) => solicitar('/compras/candy', {
    method: 'POST', body: cuerpo, headers: clave ? { 'Idempotency-Key': clave } : {},
  }),
  iniciarSesionEspectador: (cuerpo) => solicitar('/espectadores/login', { method: 'POST', body: cuerpo }),
  registrarEspectador: (cuerpo) => solicitar('/espectadores', { method: 'POST', body: cuerpo }),
  verificarCorreo: (id) => solicitar(`/espectadores/${id}/verificar-mail`, { method: 'PUT' }),
  obtenerEspectador: (id) => solicitar(`/espectadores/${id}`),
  actualizarEspectador: (id, cuerpo) => solicitar(`/espectadores/${id}`, { method: 'PUT', body: cuerpo }),
  solicitarRecuperacion: (correo) =>
    solicitar('/espectadores/solicitar-recuperacion', { method: 'POST', body: { email: correo } }),
  recuperarContrasenia: (cuerpo) =>
    solicitar('/espectadores/recuperar-contrasenia', { method: 'POST', body: cuerpo }),
  crearMetodoPago: (cuerpo) => solicitar('/metodos-pago', { method: 'POST', body: cuerpo }),
  eliminarMetodoPago: (id) => solicitar(`/metodos-pago/${id}`, { method: 'DELETE' }),
  cerrarSesion: () => solicitar('/sesion', { method: 'DELETE' }),
  calcularPrecio: (funcionId, espectadorId, precioBase, cantidad) => {
    const parametros = new URLSearchParams({
      funcionId,
      precioBase,
      cantidadEntradas: cantidad,
    })
    if (espectadorId) parametros.set('espectadorId', espectadorId)
    return solicitar(`/precios/total?${parametros}`)
  },
}

export function mensajeError(error) {
  if (!error) return 'Error desconocido'
  if (typeof error.data === 'object' && error.data?.message) return error.data.message
  return error.message || 'Ocurrió un error'
}
