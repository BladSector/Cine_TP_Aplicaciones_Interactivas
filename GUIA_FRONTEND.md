# Frontend: React y Swing

Mapa único de las dos interfaces: carpetas, archivos y funciones principales. Las reglas de negocio
y la base de datos se explican en [GUIA_BACKEND.md](GUIA_BACKEND.md). Todas las rutas parten de la
raíz del repositorio.

React es la web del espectador. Swing es el cliente de escritorio del dueño y del empleado. Ambos
envían peticiones HTTP a Spring Boot; ninguno accede directamente a MySQL. Un archivo Java dentro de
`escritorio/` pertenece a la interfaz, no a los services del backend.

## Índice

- [React: estructura y estado](#react-estructura-y-estado)
- [React: páginas](#react-páginas)
- [React: componentes](#react-componentes)
- [React: estilos y recursos](#react-estilos-y-recursos)
- [Swing: estructura y comunicación](#swing-estructura-y-comunicación)
- [Swing: módulos y vistas compartidas](#swing-módulos-y-vistas-compartidas)
- [Swing: dueño y empleado](#swing-dueño-y-empleado)
- [Recorridos para estudiar](#recorridos-para-estudiar)
- [Dónde modificar cada cosa](#dónde-modificar-cada-cosa)
- [Verificación externa](#verificación-externa)

## React: estructura y estado

```text
frontend/
  index.html, package.json, package-lock.json, vite.config.js
  src/
    main.jsx, App.jsx       Arranque y composición
    routes/                URL -> página
    pages/                 Pantallas completas
    components/            Partes visuales reutilizables
    context/               Estado compartido
    hooks/                 Lógica reutilizable con estado/efectos
    api/                   Peticiones al backend
    utils/                 Formatos y funciones auxiliares
    styles/                CSS por tema, sección y tamaño de pantalla
    assets/                Recursos importados por React
```

Un componente es una función que devuelve JSX. Su nombre normalmente coincide con el archivo. Las
fichas destacan los auxiliares y callbacks importantes, sin enumerar cada setter de `useState` ni
cada manejador trivial de un campo.

Los componentes propios, las páginas, los contextos y los hooks usan nombres en español sin
tildes ni `ñ`: `PaginaPelicula`, `MapaButacas`, `ContextoCompra` y `useReservaButacas`.
Se conservan `main.jsx`, `App.jsx`, el prefijo `use` de los hooks y las carpetas convencionales
de React. Las propiedades persistidas, los contratos HTTP y algunos métodos internos conservan
sus nombres para no romper borradores o integraciones. Un cambio de nombre de archivo no cambia
una URL, una clase CSS ni una regla del backend.

`useState` conserva estado local; `useEffect` sincroniza peticiones, eventos y temporizadores y
permite limpiarlos al salir; `useContext` consume estado compartido. `useMemo` conserva un cálculo
derivado y `useCallback` una referencia de función según sus dependencias. No guardan datos en MySQL
por sí mismos.

### Entrada y configuración

**[frontend/index.html](frontend/index.html)**

HTML inicial y nodo donde se monta React; título/metadatos, no una pantalla de compra.

**[frontend/package.json](frontend/package.json)**

Dependencias y scripts de Vite.

**[frontend/package-lock.json](frontend/package-lock.json)**

Versiones exactas resueltas por npm; se actualiza con las dependencias, no se escribe como un
componente.

**[frontend/vite.config.js](frontend/vite.config.js)**

Plugin React, servidor y proxy de API/imágenes. No define las rutas de navegación de la web.

**[frontend/src/main.jsx](frontend/src/main.jsx)**

Monta React, aplica el tema inicial e instala Router y proveedores de Context. Importa los estilos
globales.

**[frontend/src/App.jsx](frontend/src/App.jsx)**

Compone el comportamiento común de navegación/desplazamiento y las rutas.

**[frontend/src/routes/RutasAplicacion.jsx](frontend/src/routes/RutasAplicacion.jsx)**

Relaciona URL y página; usa `lazy` para diez pantallas secundarias. `RedireccionCandyAnterior` conserva
enlaces antiguos de kiosco.

`/pelicula/3` es una ruta de React; `/peliculas` es un endpoint de Spring. `EstructuraSitio` contiene el
encabezado/footer común y un `Outlet` donde se dibuja la página. `Suspense` muestra carga durante el
`import()` y `LimiteErroresRuta` ofrece recargar si falla el contenido de esa ruta. La cartelera se
carga al inicio.

### `frontend/src/api/`, `context/`, `hooks/` y `utils/`

**[api/cliente.js](frontend/src/api/cliente.js)**

`solicitar`, `descargar` y `mensajeError` centralizan HTTP, cookies (`credentials: 'include'`),
descargas y errores. `api` expone operaciones como `iniciarSesionEspectador`, `obtenerFunciones`,
`reservarButaca`, `comprar`, `comprarCandy`, `cancelarCompra` y `obtenerTicketPdf`. Aquí se cambia
el endpoint/cuerpo de una petición.

**[context/ContextoSesion.jsx](frontend/src/context/ContextoSesion.jsx)**

`ProveedorSesion` conserva sesión/perfil; `restaurarSesion`, `actualizarEspectador`, `iniciarSesionEspectador`,
`registrarEspectador`, `verificarCorreoEspectador` y `cerrarSesion`. `useSesion` consume ese estado. El ID local
ayuda a restaurar datos; no sustituye la autenticación por cookie del backend.

**[context/ContextoCatalogo.jsx](frontend/src/context/ContextoCatalogo.jsx)**

`ProveedorCatalogo`, `recargar` y `useCatalogo`: catálogo público de categorías, películas, funciones,
salas, butacas y productos. Descarta respuestas de recargas anteriores. No carga tickets privados.

**[context/ContextoCuenta.jsx](frontend/src/context/ContextoCuenta.jsx)**

`ProveedorCuenta`, `recargarTickets` y `useCuenta`: historial privado, carga, error y reintento.
Vacía datos al cerrar/cambiar sesión e ignora respuestas antiguas.

**[context/ContextoCompra.jsx](frontend/src/context/ContextoCompra.jsx)**

`ProveedorCompra`/`useCompra`: borrador `borrador` en `sessionStorage`. `iniciarCompraPelicula`,
`iniciarCompraCandy` y `iniciarMembresia` inician el tipo de compra; `alternarButaca`,
`actualizarConsumo`, `limpiarConsumos`, `marcarCandyVisitado` lo modifican. `cancelarCompraActiva`
libera reservas y limpia; `vencerReservaButacas` quita selecciones vencidas; `reiniciar` limpia el
borrador.

**[hooks/usePago.js](frontend/src/hooks/usePago.js)**

`usePago` reúne estado/validaciones del pago. `asegurarMetodoPago` obtiene/crea la tarjeta y
`pagar` arma la compra, solicita la API y procesa éxito/error. El precio definitivo lo calcula
el backend. `confirmarResultado` separa el pago confirmado de las recargas posteriores: un fallo de
lectura no vuelve a habilitar el cobro ni elimina la tarjeta utilizada. `comprobarPago` recupera un
resultado incierto con la misma referencia; para membresías solo consulta el plan, sin repetir el pago.

**[hooks/useIntentoPago.js](frontend/src/hooks/useIntentoPago.js)**

`crearClavePago` genera la referencia UUID de la compra. `useIntentoPago` conserva el intento por
espectador y pestaña, incluso al recargar, y lo borra al confirmar o recibir un rechazo definitivo.
Solo guarda IDs y cantidades, nunca datos de tarjeta ni CVV. `enviarIntentoPago` envía la compra de
entradas o Candy con `Idempotency-Key`; repetir la misma referencia devuelve el mismo ticket.

**[hooks/useReservaButacas.js](frontend/src/hooks/useReservaButacas.js)**

`comprobarReservas` consulta cada cinco segundos y actualiza el contador cada segundo. Detecta
vencimiento/pérdida de reserva; consultar no extiende los diez minutos.

**[hooks/usePagoMembresia.js](frontend/src/hooks/usePagoMembresia.js)**

Carga los planes, la membresía actual y la cotización; entrega estados de carga y el tipo de
cambio. El servicio del backend decide el precio y cuándo se aplica; el hook solo consulta esos
resultados para guiar al cliente. `PagoMembresia.jsx` recibe los datos y los presenta.

**[hooks/useDialogo.js](frontend/src/hooks/useDialogo.js)**

Manejo común de modales: foco inicial y retorno, Tab/Escape, diálogo superior y bloqueo del scroll.
`solicitarCierre` respeta `cierreDeshabilitado` mientras hay una operación.

**[utils/formato.js](frontend/src/utils/formato.js)**

`formatearImporte`, formatos de fecha y día, `horaCorta`, `valorHoy`, `sumarDias`,
`formatearFormatoFuncion`, `formatearIdioma`, `etiquetarTipoProducto`, `metodoPagoVencido`, `funcionComenzada`
, `etiquetaButaca` y `normalizarTexto`: formatos y comparaciones, sin peticiones HTTP.

**[utils/pago.js](frontend/src/utils/pago.js)**

`TARJETA_VACIA`, `formatearNumeroTarjeta`, `formatearVencimiento` y `numeroVistaPreviaTarjeta`: datos vacíos y formato
compartido de tarjetas. No procesa cobros.

`Auth` responde quién está conectado; `Catalog`, qué ofrece el cine; `Account`, qué compró esa
persona; `Purchase`, qué está preparando ahora. No poner las cuatro responsabilidades en un único
componente.

## React: páginas

### `frontend/src/pages/`

**[PaginaPeliculas.jsx](frontend/src/pages/PaginaPeliculas.jsx)**

`/catalogo`: todas las películas, sin limitarse al día seleccionado en Cartelera. Incluye películas
sin programación; si se filtra por formato o idioma, exige una próxima función que cumpla ambos
filtros. Utiliza `PaginaCartelera` con `modoCatalogo` para compartir filtros y flujo de compra.
`TarjetaPelicula` con `mostrarFechas` despliega las próximas funciones agrupadas por día, formato e idioma,
sin cambiar de página al abrir el listado. Elegir un horario inicia el mismo flujo de compra que
Cartelera. La URL no usa `/peliculas` porque ese endpoint pertenece a la API.

**[PaginaCartelera.jsx](frontend/src/pages/PaginaCartelera.jsx)**

`/`: filtros, fecha y películas. `seleccionarFuncion`/`iniciarCompra` abren compra o acceso;
`reemplazarCompraActiva` confirma reemplazar otra compra. En modo `modoCatalogo` muestra todas las
películas y fechas sin galería ni selector de día; conserva las comprobaciones de sesión/carrito.

**[PaginaPelicula.jsx](frontend/src/pages/PaginaPelicula.jsx)**

`/pelicula/:id`: ficha y próximas funciones agrupadas por día, sin selector de fechas.
`funcionesDisponibles` ordena por fecha/hora y `funcionesPorDia` agrupa el listado; se utiliza
`formatearDiaFuncion` de `utils/formato.js`, compartido con las tarjetas del catálogo.
`continuarAButacas`/`iniciarCompraSeleccionada`
continúan o abren autenticación; `reemplazarCompraActiva` resuelve una compra previa.

**[PaginaCandy.jsx](frontend/src/pages/PaginaCandy.jsx)**

`/candy`: compra solo de productos. `continuarAlPago` continúa con los productos seleccionados.
Reutiliza `CatalogoCandy`.

**[PaginaClub.jsx](frontend/src/pages/PaginaClub.jsx)**

`/club`: planes y acciones. `gestionarMembresia`, `irAlPago`, `adquirir` y `confirmarBaja`
coordinan elección/contratación/baja; muestra condiciones recibidas del servidor.

**[PaginaCuenta.jsx](frontend/src/pages/PaginaCuenta.jsx)**

`/cuenta` y fragmentos `#perfil`, `#pagos`, `#entradas`, `#membresia`. `cambiarModo`,
`gestionarAcceso`, `verificarCorreo` y `completarRecuperacion` coordinan los formularios de acceso y las
secciones.

**[PaginaNosotros.jsx](frontend/src/pages/PaginaNosotros.jsx)**

`/nosotros`: información de la empresa y equipo.

**[PaginaLegal.jsx](frontend/src/pages/PaginaLegal.jsx)**

`/privacidad` y `/normas`: contenido según el tipo de página.

**[PaginaProvisional.jsx](frontend/src/pages/PaginaProvisional.jsx)**

Páginas informativas temporales de Próximamente/Experiencias; existen como rutas aunque no estén en
el menú principal.

### `frontend/src/pages/compra/`

**[PaginaAccesoCompra.jsx](frontend/src/pages/compra/PaginaAccesoCompra.jsx)**

Redirige a la película indicando que debe abrirse el acceso lateral; no contiene otro formulario de
login.

**[PaginaButacasCompra.jsx](frontend/src/pages/compra/PaginaButacasCompra.jsx)**

`cargarReservas` consulta disponibilidad; `estaNoDisponible` decide qué se puede seleccionar
visualmente; `alternarButacaSeleccionada` reserva/libera en la API antes de actualizar el borrador. El plano
lo dibuja `MapaButacas`.

**[PaginaCandyCompra.jsx](frontend/src/pages/compra/PaginaCandyCompra.jsx)**

Selección opcional de productos dentro de una compra de entradas. `continuarAlPago` registra la
visita al paso y continúa: se visita Candy aunque no se agreguen productos.

**[PaginaPagoCompra.jsx](frontend/src/pages/compra/PaginaPagoCompra.jsx)**

Compone formulario, resumen y resultado. Usa `usePago` y las variantes `soloCandy`
/`soloMembresia`; no concentra toda la lógica del pago.

**[PaginaCompraExitosa.jsx](frontend/src/pages/compra/PaginaCompraExitosa.jsx)**

Contenedor visual de confirmación con `children`, dimensiones y confeti; `dibujarPochoclo` dibuja la
animación. Lo usa `CompraExitosa`, no tiene ruta propia.

**[CompraExitosaPage.css](frontend/src/pages/compra/CompraExitosaPage.css)**

Marco/animación de esa confirmación; el canvas no debe bloquear clics.

Los pasos esperan la carga del catálogo antes de decidir que faltan datos y redirigir. Recargar la
página no debe confundir una petición todavía pendiente con una compra inexistente.

## React: componentes

### `frontend/src/components/layout/`

**[EstructuraSitio.jsx](frontend/src/components/layout/EstructuraSitio.jsx)**

Estructura persistente, navegación, menú móvil, `Outlet`, carga/error de ruta, avisos y footer.

**[AccionesEncabezado.jsx](frontend/src/components/layout/AccionesEncabezado.jsx)**

Compone lupa, carrito, tema y usuario; coordina apertura del acceso lateral.

**[BuscadorPeliculasEncabezado.jsx](frontend/src/components/layout/BuscadorPeliculasEncabezado.jsx)**

Lupa, input y resultados con portadas. `cerrarBuscador` y `abrirPelicula` cierran/navegan; maneja clic
exterior.

**[CarritoActivo.jsx](frontend/src/components/layout/CarritoActivo.jsx)**

Carrito al salir del flujo, precio estimado y tiempo. `continuarCompra` retoma; `cancelarCompra`
cancela tras confirmación. Los datos viven en `ContextoCompra`.

**[MenuUsuario.jsx](frontend/src/components/layout/MenuUsuario.jsx)**

Cuenta y enlaces; `alternarMenu`, `gestionarMembresia`, `gestionarCierreSesion`. El cierre de sesión requiere
confirmación.

**[AvisoReservaVencida.jsx](frontend/src/components/layout/AvisoReservaVencida.jsx)**

Avisos de compra conservada y reserva vencida; no decide la duración de la reserva.

**[PieSitio.jsx](frontend/src/components/layout/PieSitio.jsx)**

Marca, enlaces legales/Sobre nosotros y modal Contacto con datos ficticios.

### `frontend/src/components/cartelera/`

**[FiltrosCatalogo.jsx](frontend/src/components/cartelera/FiltrosCatalogo.jsx)**

Selectores compartidos de género, formato e idioma entre Cartelera y Películas. Recibe valores y
callbacks; cada página aplica sus filtros y conserva su selección sin duplicar el formulario.

**[GaleriaAcordeon.jsx](frontend/src/components/cartelera/GaleriaAcordeon.jsx)**

Galería dinámica. `medir`/`aplicarDistribucion` ajustan distribución; `actualizarModo`, `gestionarEntradaPuntero`,
`gestionarClic` y `gestionarTeclaPresionada` coordinan interacción y modo automático.

**[AccordionGallery.css](frontend/src/components/cartelera/AccordionGallery.css)**

Aspecto y transiciones exclusivos de la galería.

**[SelectorFechas.jsx](frontend/src/components/cartelera/SelectorFechas.jsx)**

Selector horizontal de días. `desplazarFechas` usa flechas; `iniciarArrastre`/`moverArrastre`/`finalizarArrastre` permiten
arrastrar; `actualizarExtremos` ajusta extremos.

**[TarjetaPelicula.jsx](frontend/src/components/cartelera/TarjetaPelicula.jsx)**

Portada clickeable, información y despliegue de funciones de una película. `idiomaAbreviado` abrevia
la etiqueta de idioma.

### `frontend/src/components/compra/`

**[MapaButacas.jsx](frontend/src/components/compra/MapaButacas.jsx)**

Dibuja pantalla, filas, espacios y butacas con etiquetas/colores. Recibe datos y callback de
selección; no reserva directamente en MySQL.

**[TemporizadorReservaButacas.jsx](frontend/src/components/compra/TemporizadorReservaButacas.jsx)**

Presenta el tiempo restante y la advertencia visual.

**[PasosCompra.jsx](frontend/src/components/compra/PasosCompra.jsx)**

Pasos, enlaces y estado visual del recorrido.

**[CatalogoCandy.jsx](frontend/src/components/compra/CatalogoCandy.jsx)**

Productos, fotos, pestañas y cantidades; `construirElementosCatalogo` agrupa opciones, `saborPochoclos`
distingue sabores y `describirProducto` prepara descripciones.

**[ResumenPedido.jsx](frontend/src/components/compra/ResumenPedido.jsx)**

Resumen reutilizado: película, función, butacas, productos y total; botones de edición/eliminación
con confirmación. Recibe las acciones por props.

**[ResumenPago.jsx](frontend/src/components/compra/ResumenPago.jsx)**

Conecta los Context y enlaces del pago con `ResumenPedido`.

**[BarraPagoMovil.jsx](frontend/src/components/compra/BarraPagoMovil.jsx)**

Barra inferior del celular: importe, continuar y detalles desplegables.

**[SelectorMetodoPago.jsx](frontend/src/components/compra/SelectorMetodoPago.jsx)**

Tarjetas guardadas/nueva tarjeta y opción de guardar. `actualizarTarjeta` modifica campos locales; utiliza
la presentación común `TarjetaPago`.

**[SelectorMesVencimiento.jsx](frontend/src/components/compra/SelectorMesVencimiento.jsx)**

Calendario mes/año para vencimiento, compartido por el pago de compras y el alta de tarjetas en el
perfil; `obtenerAnio` obtiene el año y los manejadores de clic
exterior/Escape cierran el selector.

**[PagoMembresia.jsx](frontend/src/components/compra/PagoMembresia.jsx)**

Presentación del plan; recibe los datos consultados por el hook `usePagoMembresia`. Muestra lo que se
cobrará; las reglas están en `MembresiaService`.

**[CompraExitosa.jsx](frontend/src/components/compra/CompraExitosa.jsx)**

Presenta éxito de compra/membresía y compone el comprobante con `PaginaCompraExitosa` y
`DetalleTicket`.

**[PagoPorConfirmar.jsx](frontend/src/components/compra/PagoPorConfirmar.jsx)**

Pantalla para una respuesta perdida o un resultado de pago incierto. Permite comprobar el mismo
intento o revisar la cuenta, sin presentar la compra como rechazada. Tiene prioridad sobre la
redirección por reserva vencida; no extiende ni recupera una reserva ya vencida.

### `frontend/src/components/cuenta/` y `auth/`

**[PanelAccesoCompra.jsx](frontend/src/components/cuenta/PanelAccesoCompra.jsx)**

Panel lateral en un portal al `body`; `cambiarModo`, `iniciarSesion`, `registrarCuenta`,
`verificarCorreo`, `abrirRecuperacion` y `completarRecuperacion` coordinan acceso y continuación.

**[FormularioPerfil.jsx](frontend/src/components/cuenta/FormularioPerfil.jsx)**

`guardarPerfil` actualiza datos; `confirmarNuevoCorreo` confirma el nuevo correo. Reutiliza recuperación
para cambiar contraseña por correo simulado.

**[ListaMetodosPago.jsx](frontend/src/components/cuenta/ListaMetodosPago.jsx)**

Listado/formulario de tarjetas; `agregarTarjeta`, `eliminarTarjeta`, `actualizarTarjeta` y
`cerrarFormularioTarjeta`.

**[ListaMisEntradas.jsx](frontend/src/components/cuenta/ListaMisEntradas.jsx)**

Historial de tickets, compras de Candy y apertura del detalle. Lee los tickets privados de
`ContextoCuenta`.

**[PanelMembresia.jsx](frontend/src/components/cuenta/PanelMembresia.jsx)**

Plan actual y acciones; `gestionarMembresia` y `confirmarBaja`.

**[auth/FormularioIngreso.jsx](frontend/src/components/cuenta/auth/FormularioIngreso.jsx)**

Correo/contraseña, error y enlace de recuperación. Recibe por props qué ejecutar al enviar.

**[auth/FormularioRegistro.jsx](frontend/src/components/cuenta/auth/FormularioRegistro.jsx)**

Datos personales y doble contraseña; `agruparCamposNombre` adapta la disposición de nombre/apellido.

**[auth/RecuperacionContrasenia.jsx](frontend/src/components/cuenta/auth/RecuperacionContrasenia.jsx)**

`solicitarRecuperacion` solicita recuperación; `finalizarRecuperacion` envía token/contraseña nueva. Incluye
correo simulado; `correoFijo` evita pedir de nuevo el correo en perfil.

**[auth/VerificacionCorreo.jsx](frontend/src/components/cuenta/auth/VerificacionCorreo.jsx)**

Muestra el correo simulado y ejecuta el callback de confirmación.

Login y registro se comparten entre `PaginaCuenta` y `PanelAccesoCompra`; recuperación también se
reutiliza en `FormularioPerfil`. La pantalla decide cuándo abrir/cerrar y qué hacer después, sin copiar
los campos en cada lugar.

### `frontend/src/components/tickets/` y `common/`

**[tickets/DetalleTicket.jsx](frontend/src/components/tickets/DetalleTicket.jsx)**

Entradas, consumos, QR y código manual. `agruparEntradas` agrupa la presentación, `descargarPdf`
solicita el archivo, `cancelarCompra` solicita cancelación y `formatearLimiteCancelacion` presenta el
límite recibido.
El temporizador deshabilita la cancelación al superar ese límite. Ante un 409,
`recargarComprobante` obtiene el estado actual y evita seguir ofreciendo una acción desactualizada.

**[common/Modal.jsx](frontend/src/components/common/Modal.jsx)**

Portal y estructura de ventana; delega foco/teclado en `useDialogo`.

**[common/DialogoConfirmacion.jsx](frontend/src/components/common/DialogoConfirmacion.jsx)**

Confirmación y botones/estado de procesamiento. La operación concreta llega por callback.

**[common/TarjetaPago.jsx](frontend/src/components/common/TarjetaPago.jsx)**

Apariencia común de la tarjeta en perfil y pago; admite controles recibidos como `children`, sin
llamadas HTTP.

**[common/IndicadorCarga.jsx](frontend/src/components/common/IndicadorCarga.jsx)**

Indicador de carga compartido.

**[common/Loader.css](frontend/src/components/common/Loader.css)**

Animación/aspecto del indicador.

**[common/VolverArriba.jsx](frontend/src/components/common/VolverArriba.jsx)**

Desplazamiento al cambiar de ruta. No es el único código del proyecto que puede cambiar el scroll.

**[common/LimiteErroresRuta.jsx](frontend/src/components/common/LimiteErroresRuta.jsx)**

Componente de clase: `getDerivedStateFromError` activa el estado de error y `render` ofrece recarga
manual. No reemplaza los errores de peticiones de `client.js`.

## React: estilos y recursos

El encabezado muestra menú desplegable hasta 1100 px para evitar superposiciones; en tablet deja
marca, acciones y menú en la misma fila. El resto de los cortes responsive conserva sus medidas.
Hasta 1100 px, los menús de navegación y cuenta son cuadros compactos debajo de sus controles,
con fondo sólido, ancho máximo de 260 px y estilo de opciones compartido. Cartelera no lleva fondo
naranja en ese desplegable; conserva la indicación de enlace
activo. Al utilizar una acción del encabezado se cierra el menú principal.

Buscar primero la clase en el JSX y después su regla CSS. Revisar finalmente las media queries;
agregar otra regla al final de cualquier hoja puede esconder el origen del problema.

### `frontend/src/styles/`

**[global.css](frontend/src/styles/global.css)**

Entrada de estilos y orden de `@import`; no debe concentrar todas las reglas.

**[theme.css](frontend/src/styles/theme.css)**

Variables compartidas y temas claro/oscuro; filtros e intensidad del fondo.

**[base.css](frontend/src/styles/base.css)**

Base del documento, tipografía, formularios y elementos comunes; `body::before` coloca el fondo sin
interceptar clics.

**[layout/header.css](frontend/src/styles/layout/header.css)**

Navegación, lupa, acciones, menú de usuario y carrito.

**[layout/footer.css](frontend/src/styles/layout/footer.css)**

Distribución, márgenes y espaciado del pie.

**[pages/cartelera.css](frontend/src/styles/pages/cartelera.css)**

Filtros, tira de días, películas y funciones desplegadas en cartelera.

**[pages/compra.css](frontend/src/styles/pages/compra.css)**

Ficha de película, opciones de función, plano, resumen y pago. Aquí están tamaños iguales y marco
naranja completo de la función seleccionada.

**[pages/cuenta.css](frontend/src/styles/pages/cuenta.css)**

Secciones/formularios de Mi cuenta.

**[pages/club.css](frontend/src/styles/pages/club.css)**

Planes de membresía y beneficios.

**[pages/about.css](frontend/src/styles/pages/about.css)**

Empresa/equipo en Sobre nosotros.

**[pages/legal.css](frontend/src/styles/pages/legal.css)**

Lectura de políticas y normas.

**[components/cards.css](frontend/src/styles/components/cards.css)**

Tarjetas bancarias/productos y estados de selección.

**[components/modals.css](frontend/src/styles/components/modals.css)**

Modales, fondo, acceso lateral y botones.

**[components/tickets.css](frontend/src/styles/components/tickets.css)**

Historial, comprobante, QR y estados.

**[responsive.css](frontend/src/styles/responsive.css)**

Índice de adaptaciones: importa los diez archivos siguientes en orden.

**[responsive/tablet.css](frontend/src/styles/responsive/tablet.css)**

Ajustes generales hasta 900 px.

**[responsive/mobile-header.css](frontend/src/styles/responsive/mobile-header.css)**

Encabezado/acciones del celular, hasta 640 px.

**[responsive/mobile-cartelera.css](frontend/src/styles/responsive/mobile-cartelera.css)**

Cartelera y filtros del celular.

**[responsive/mobile-pelicula.css](frontend/src/styles/responsive/mobile-pelicula.css)**

Ficha, días y funciones del celular.

**[responsive/mobile-compra.css](frontend/src/styles/responsive/mobile-compra.css)**

Plano y pasos de compra del celular.

**[responsive/mobile-club.css](frontend/src/styles/responsive/mobile-club.css)**

Distribución de membresías del celular.

**[responsive/mobile-candy.css](frontend/src/styles/responsive/mobile-candy.css)**

Catálogo de Candy del celular.

**[responsive/mobile-summary.css](frontend/src/styles/responsive/mobile-summary.css)**

Resumen y barra inferior del celular.

**[responsive/mobile-overlays-footer.css](frontend/src/styles/responsive/mobile-overlays-footer.css)**

Modales, QR y footer del celular.

**[responsive/small-phone.css](frontend/src/styles/responsive/small-phone.css)**

Ajustes adicionales hasta 390 px.

Las hojas `mobile-*` se aplican hasta 640 px; los tres CSS locales de galería, carga y confirmación
están junto a sus componentes y ya aparecen en las fichas anteriores. Conservar el orden de imports
para no cambiar accidentalmente la cascada.

[frontend/src/assets/cinema-background.png](frontend/src/assets/cinema-background.png) es el fondo
importado por Vite. Su encuadre vive en `base.css` y su adaptación al tema en `theme.css`. Las
portadas y fotos de productos servidas por `/images/...` están en
`src/main/resources/static/images/`, en el backend; no dentro del estado de React.

`frontend/node_modules/` contiene dependencias y `frontend/dist/` el build generado. Se
estudia/edita `src/`, no esos directorios. Las variables públicas de Vite y el código del navegador
no son un lugar para guardar contraseñas de MySQL o secretos SMTP.

## Swing: estructura y comunicación

Todas las rutas de esta parte comienzan en `src/main/java/com/tp/cine/escritorio/`.

```text
inicio/                 Entrada y login
comun/                  Ventana, navegación y HTTP
  api/                  Endpoints por tema
  datos/                Carga compartida de salas y funciones por sesión
  modulos/              Coordinación de acciones y estado de pantalla
  paneles/              Vistas reutilizadas entre roles
  componentes/          Tabla, buscador, plano y visor
  dialogos/             Formularios compartidos de incidencias
  util/                 Formatos, tablas, HTML y botones
duenio/                 Composición del dueño
  modulos/, paneles/, dialogos/
empleado/               Composición del empleado
  modulos/              Avisos para empleados
```

### Inicio, ventana y API

**[inicio/AplicacionEscritorio.java](src/main/java/com/tp/cine/escritorio/inicio/AplicacionEscritorio.java)**

`main` y `configurarApariencia`: inician Swing en el hilo de eventos y crean el login. La dirección
de API se toma de `cine.api.url`.

**[inicio/VentanaInicioSesion.java](src/main/java/com/tp/cine/escritorio/inicio/VentanaInicioSesion.java)**

`construirVista`, `iniciarSesion` y `mostrarError`: formulario de acceso y apertura de la ventana
del rol recibido.

**[comun/VentanaPrincipal.java](src/main/java/com/tp/cine/escritorio/comun/VentanaPrincipal.java)**

`crearPanelPersonal`, cabecera/menú, `cerrarSesion` y `salirAplicacion`. Decide entre panel del
dueño/empleado, no contiene todos sus formularios.

**[comun/PanelPersonalBase.java](src/main/java/com/tp/cine/escritorio/comun/PanelPersonalBase.java)**

`agregarGrupo`, `agregarSeccion`, `mostrarSeccion`, `registrarModulo`, `recargar`, `detener`.
Menú y `CardLayout` conservan las secciones y su ciclo de vida.

**[comun/ClienteApi.java](src/main/java/com/tp/cine/escritorio/comun/ClienteApi.java)**

`get`, `post`, `put`, `delete` delegan en `enviar`; configura `HttpClient`, cookies, JSON,
tiempo de espera y errores.

**[comun/api/SesionApi.java](src/main/java/com/tp/cine/escritorio/comun/api/SesionApi.java)**

`iniciarSesion`, `consultarSesion`, `cerrarSesion`: acceso del personal.

**[comun/api/CarteleraApi.java](src/main/java/com/tp/cine/escritorio/comun/api/CarteleraApi.java)**

Consulta/CRUD de categorías, películas y funciones; `consultarEntradasActivas`/`actualizarHorario`.
Tener el método no autoriza a cualquier rol a usarlo.

**[comun/api/SalasApi.java](src/main/java/com/tp/cine/escritorio/comun/api/SalasApi.java)**

Consulta/distribución/estado de salas, butacas y avisos; `cambiarEstado`,
`marcarButacaFueraDeServicio`, `habilitarButaca`, consultas y lectura de avisos.
`listarButacasOcupadas(funcionId)` consulta `/funciones/{id}/butacas-ocupadas`: la venta
ocupa un lugar para esa función, no para todas las funciones de la sala.
`consultarImpactoButacaFueraDeServicio` obtiene las ventas que deben mostrarse antes de confirmar
el mantenimiento.

**[comun/api/TicketsApi.java](src/main/java/com/tp/cine/escritorio/comun/api/TicketsApi.java)**

`listarTickets`, `buscarPorId`, `buscarPorQr`, `validarEntradas`, `entregarConsumos`,
`reembolsarTicket`, `listarConsumos`, `entregarConsumo`.

**[comun/api/ProductosApi.java](src/main/java/com/tp/cine/escritorio/comun/api/ProductosApi.java)**

`listarProductos`, `crearProducto`, `actualizarProducto`, `eliminarProducto`.

**[comun/api/PersonalApi.java](src/main/java/com/tp/cine/escritorio/comun/api/PersonalApi.java)**

Listar/crear empleados, activar/desactivar y `restablecerContrasenia`.

**[comun/api/AuditoriaApi.java](src/main/java/com/tp/cine/escritorio/comun/api/AuditoriaApi.java)**

`listarActividad` consulta la auditoría del sistema.

Las clases `...Api` eligen URL, método y datos; `ClienteApi` realiza el transporte. No son
repositories ni services del backend.

**[comun/datos/CatalogoSalas.java](src/main/java/com/tp/cine/escritorio/comun/datos/CatalogoSalas.java)**

Cada sesión crea un catálogo compartido por sus vistas. `recargar` reúne las lecturas de salas
y funciones sin duplicarlas si ya hay una consulta pendiente. `alActualizar` suscribe las vistas;
`actualizarTrasCambio` exige una lectura nueva si se editó algo mientras cargaba. `detener`
elimina suscripciones y evita publicar resultados de una sesión cerrada. No es una caché global
ni reemplaza la actualización de ocupación por función.

## Swing: módulos y vistas compartidas

### `comun/modulos/` y `comun/paneles/`

La tabla de Consumos muestra el espectador del ticket, recibido desde `/items-consumo` como
`espectadorNombre`; se puede buscar por ese nombre y verlo en el detalle. No requiere otra tabla
ni consulta individual por consumo. Los ítems sin ticket muestran un guion.

**[modulos/ModuloSwing.java](src/main/java/com/tp/cine/escritorio/comun/modulos/ModuloSwing.java)**

Base de coordinadores. `consultar` realiza lecturas versionadas; `ejecutar` operaciones;
`mostrarDetalle`/`mostrarDetalleConAccion` presentan información; `detener` evita actualizaciones
tardías.

**[modulos/SalasModulo.java](src/main/java/com/tp/cine/escritorio/comun/modulos/SalasModulo.java)**

`aplicarCatalogo` actualiza las tablas con los datos recibidos de `CatalogoSalas`.
`mostrarFormularioEstadoSala` gestiona el estado y los avisos de la sala. El plano tiene su
propio módulo; no se coordina desde esta clase.

**[modulos/ButacasModulo.java](src/main/java/com/tp/cine/escritorio/comun/modulos/ButacasModulo.java)**

`panel` entrega el plano compartido por dueño y empleado. `aplicarCatalogo` recibe las salas y
funciones de la carga compartida; `cargarButacas` consulta su estado físico y la ocupación.
`mostrarFormularioButacaFueraServicio` y `habilitarButacaFueraServicio` gestionan
incidencias según rol, sin contener reglas de negocio del servidor.
`mostrarFormularioAvisoButaca` consulta el impacto en segundo plano y solo envía la confirmación
de ventas afectadas después de aceptar la advertencia.
El selector de función del plano permite consultar entradas vendidas o el estado general
de la sala. `actualizarFuncionesPlano` filtra las funciones de la sala elegida;
`cargarButacas` consulta butacas y ocupación con `SwingWorker`. Un `Timer` actualiza el plano
cada 5 segundos mientras está visible y se detiene al ocultarlo o cerrar sesión.
Las respuestas de una selección anterior se descartan con `versionPlano`.

**[modulos/VentasModulo.java](src/main/java/com/tp/cine/escritorio/comun/modulos/VentasModulo.java)**

`cargarTickets`/`cargarConsumos`, `leerQrAcceso`, `validarEntradasManualmente`,
`entregarConsumosPorQr`, `entregarConsumosManualmente`, `reembolsarTicket`. Confirma acciones y
advierte si quedan productos pendientes al ingresar.
QR y selección manual consultan primero el ticket y usan la misma operación de validación o
entrega. `ejecutarCambio` evita envíos simultáneos desde el módulo y recarga el estado ante 409.

**[paneles/ButacasPanel.java](src/main/java/com/tp/cine/escritorio/comun/paneles/ButacasPanel.java)**

Selectores de sala y función, plano, controles y botones según rol; informa acciones al módulo
por callbacks. "Estado general" no incluye ventas ni reservas temporales; una función
seleccionada muestra sus entradas vendidas, sin incluir reservas de compras sin finalizar.

**[paneles/TicketsPanel.java](src/main/java/com/tp/cine/escritorio/comun/paneles/TicketsPanel.java)**

QR, buscador, tabla y botones de entradas/reembolso. Informa selección y también `null` cuando se
limpia.

**[paneles/ConsumosPanel.java](src/main/java/com/tp/cine/escritorio/comun/paneles/ConsumosPanel.java)**

Campo QR, tabla y botones de entrega/recarga de productos.

El panel construye controles; el módulo decide qué consultar y qué acción ejecutar. `ModuloSwing`
usa `SwingWorker`: `doInBackground` hace HTTP y `done` actualiza Swing en el EDT. No hacer una
petición lenta directamente dentro del evento de un botón.

### `comun/componentes/`, `dialogos/` y `util/`

**[componentes/PanelConTabla.java](src/main/java/com/tp/cine/escritorio/comun/componentes/PanelConTabla.java)**

Contenedor de título, ayuda, buscador y tabla con desplazamiento.

**[componentes/BuscadorTabla.java](src/main/java/com/tp/cine/escritorio/comun/componentes/BuscadorTabla.java)**

`conectarFiltro` y `configurarOrdenInicial`: búsqueda literal/orden de filas.

**[componentes/VisorDetalle.java](src/main/java/com/tp/cine/escritorio/comun/componentes/VisorDetalle.java)**

Visor HTML de solo lectura para cuadros de información. No es el frontend web.

**[componentes/MapaButacasPanel.java](src/main/java/com/tp/cine/escritorio/comun/componentes/MapaButacasPanel.java)**

`mostrar`/`mostrarSinSala` dibujan pantalla, filas, butacas, huecos y leyenda; `colorEstado` elige
colores. Emite clics sin hacer HTTP ni guardar estados.
`ocupadaEnFuncion` marca visualmente las butacas vendidas en gris, sin modificar el estado
físico de la butaca. Una butaca fuera de servicio conserva el rojo aunque tenga una venta.

**[dialogos/DialogoEstadoSala.java](src/main/java/com/tp/cine/escritorio/comun/dialogos/DialogoEstadoSala.java)**

`mostrar`: estado, descripción y destinatario; exige descripción para Problema particular.

**[dialogos/DialogoEstadoButaca.java](src/main/java/com/tp/cine/escritorio/comun/dialogos/DialogoEstadoButaca.java)**

`mostrar`: incidencia de butaca con comentario opcional y destinatario.
`confirmarImpacto` presenta las entradas, tickets y funciones futuras afectados. Cancelar es la
opción inicial; confirmar mantenimiento no cancela ni reasigna esas entradas.

**[dialogos/SelectorDestinatario.java](src/main/java/com/tp/cine/escritorio/comun/dialogos/SelectorDestinatario.java)**

Control compartido para seleccionar empleado activo o aviso a todos.

**[util/ConfiguradorTablas.java](src/main/java/com/tp/cine/escritorio/comun/util/ConfiguradorTablas.java)**

`tabla`, `tablaAdministracion`, `modelo`, `ordenarColumnas` y `configurarAnchos`: modelos no
editables, selección y dimensiones. `limpiar` vacía filas.

**[util/DetalleHtml.java](src/main/java/com/tp/cine/escritorio/comun/util/DetalleHtml.java)**

`inicioHtml`, `campoHtml`, `tituloHtml`, `seccionHtml`, `itemHtml` y `escaparHtml`: detalle
legible y datos escapados.

**[util/FormatoSwing.java](src/main/java/com/tp/cine/escritorio/comun/util/FormatoSwing.java)**

`nombreFormato`/`nombreIdioma`/`nombreEstado...` muestran etiquetas; `codigoFormato`
/`codigoIdioma`/`codigoEstadoSala` convierten hacia la API.

**[util/TextoBusqueda.java](src/main/java/com/tp/cine/escritorio/comun/util/TextoBusqueda.java)**

`normalizarBusqueda` ignora mayúsculas y tildes para comparar; no modifica los datos guardados.

**[util/BotonesSwing.java](src/main/java/com/tp/cine/escritorio/comun/util/BotonesSwing.java)**

`boton` construye un botón común que ejecuta el `Runnable` recibido.

## Swing: dueño y empleado

### `duenio/` y `duenio/modulos/`

**[DuenioPanel.java](src/main/java/com/tp/cine/escritorio/duenio/DuenioPanel.java)**

Crea módulos y grupos/secciones del menú del dueño, y registra recarga/detención.

**[AdministracionPanel.java](src/main/java/com/tp/cine/escritorio/duenio/AdministracionPanel.java)**

Compone cinco CRUD y carga sus datos compartidos; `recargar` y `detener`. Expone paneles de
categorías/películas/salas/funciones/productos sin otro nivel de pestañas.
Consulta categorías, películas y productos; recibe salas y funciones del mismo `CatalogoSalas`
que utiliza el plano. `aplicarDatos` reúne ambos grupos para los CRUD. Después de una modificación,
`actualizarTrasCambio` renueva el catálogo y los datos complementarios.

**[modulos/CrudModulo.java](src/main/java/com/tp/cine/escritorio/duenio/modulos/CrudModulo.java)**

Base de los cinco CRUD: `nuevo`, `mostrarDetalle`, `guardar`, `confirmarEliminacion`,
`aplicarDatos`, `recargar`. Delega datos/formulario/descripcion en las subclases.

**[modulos/DatosAdministracion.java](src/main/java/com/tp/cine/escritorio/duenio/modulos/DatosAdministracion.java)**

Datos de la carga conjunta; `vacios`, `opcionesCategorias`, `opcionesPeliculas`, `opcionesSalas`
preparan listas/combos. No es una entidad de MySQL.

**[modulos/CategoriasModulo.java](src/main/java/com/tp/cine/escritorio/duenio/modulos/CategoriasModulo.java)**

Implementa `registros`, `agregarFila`, `formulario`, `eliminarRegistro` y `descripcion` de
categorías y sus películas asociadas.

**[modulos/PeliculasModulo.java](src/main/java/com/tp/cine/escritorio/duenio/modulos/PeliculasModulo.java)**

Los mismos puntos del CRUD para películas, portada y funciones/salas asociadas.

**[modulos/FuncionesModulo.java](src/main/java/com/tp/cine/escritorio/duenio/modulos/FuncionesModulo.java)**

CRUD de programación; `mostrarFormulario` consulta entradas activas y advierte antes de editar.

**[modulos/SalasAdministracionModulo.java](src/main/java/com/tp/cine/escritorio/duenio/modulos/SalasAdministracionModulo.java)**

CRUD de sala/distribución y `cambiarEstado`; detalle de funciones programadas. No es el coordinador
del mapa operativo `ButacasModulo`.

**[modulos/ProductosModulo.java](src/main/java/com/tp/cine/escritorio/duenio/modulos/ProductosModulo.java)**

CRUD de productos, descripción e imagen.

**[modulos/PersonalModulo.java](src/main/java/com/tp/cine/escritorio/duenio/modulos/PersonalModulo.java)**

`cargarEmpleados`, `mostrarFormularioEmpleado`, `cambiarEstadoEmpleado`,
`mostrarRestablecimientoContrasenia`.

**[modulos/ActividadModulo.java](src/main/java/com/tp/cine/escritorio/duenio/modulos/ActividadModulo.java)**

`cargarAuditorias`, `nombrePerfilAuditoria`, `nombreAccionAuditoria`, `detalleActividad`: tabla
amigable y diferenciación de dueño/empleado.

### `duenio/paneles/`

Estos archivos contienen la disposición visual y callbacks, no las reglas de negocio.

**[CrudAdministracionPanel.java](src/main/java/com/tp/cine/escritorio/duenio/paneles/CrudAdministracionPanel.java)**

Tabla común, nuevo, recarga y apertura de detalle por doble clic.

**[CategoriasPanel.java](src/main/java/com/tp/cine/escritorio/duenio/paneles/CategoriasPanel.java)**

Categorías.

**[PeliculasPanel.java](src/main/java/com/tp/cine/escritorio/duenio/paneles/PeliculasPanel.java)**

Películas.

**[FuncionesAdminPanel.java](src/main/java/com/tp/cine/escritorio/duenio/paneles/FuncionesAdminPanel.java)**

Funciones del dueño.

**[SalasAdminPanel.java](src/main/java/com/tp/cine/escritorio/duenio/paneles/SalasAdminPanel.java)**

Salas del dueño.

**[ProductosPanel.java](src/main/java/com/tp/cine/escritorio/duenio/paneles/ProductosPanel.java)**

Productos del Candy.

**[EmpleadosPanel.java](src/main/java/com/tp/cine/escritorio/duenio/paneles/EmpleadosPanel.java)**

Alta, contraseña, activación/desactivación y recarga del personal.

**[ActividadPanel.java](src/main/java/com/tp/cine/escritorio/duenio/paneles/ActividadPanel.java)**

Tabla de auditoría y referencia visual de perfiles.

### `duenio/dialogos/`

En `EditorDistribucionSala`, el selector de herramienta permite marcar un espacio para silla de
ruedas, representado en azul y con el símbolo de accesibilidad. Sus coordenadas se envían con
`espacioSillaDeRuedas`; al editar se recupera esta configuración. `MapaButacas` utiliza el mismo dato
para mostrar el símbolo, una descripción accesible y la leyenda durante la compra web, sin
cambiar las reglas de reservas ni ocupación. `MapaButacasPanel` también distingue estos lugares.

Los formularios devuelven `Optional<Datos>`: si se cancela, el módulo no envía la modificación. Los
`record Datos` agrupan campos de interfaz; no son nuevas entidades JPA.

**[DialogoCategoria.java](src/main/java/com/tp/cine/escritorio/duenio/dialogos/DialogoCategoria.java)**

`mostrar`: nombre de categoría.

**[DialogoPelicula.java](src/main/java/com/tp/cine/escritorio/duenio/dialogos/DialogoPelicula.java)**

`mostrar`: título, duración, descripción, categoría y portada local.

**[DialogoFuncion.java](src/main/java/com/tp/cine/escritorio/duenio/dialogos/DialogoFuncion.java)**

`mostrar`: fecha, horario, búsqueda de película/sala, formato, idioma y precio.

**[DialogoSala.java](src/main/java/com/tp/cine/escritorio/duenio/dialogos/DialogoSala.java)**

`mostrarNueva`, `mostrarEdicion`, `mostrar`: nombre, editor de distribución y confirmación.

**[EditorDistribucionSala.java](src/main/java/com/tp/cine/escritorio/duenio/dialogos/EditorDistribucionSala.java)**

`nuevo`/`desde` preparan el plano; `cambiarDimensiones` y `dibujarMapa` ajustan filas/posiciones,
`pintarButaca` representa cada lugar editable.

**[DialogoProducto.java](src/main/java/com/tp/cine/escritorio/duenio/dialogos/DialogoProducto.java)**

`mostrar`: nombre, descripción, precio, tipo, tamaño e imagen; el formulario actual no tiene stock.

**[DialogoEmpleado.java](src/main/java/com/tp/cine/escritorio/duenio/dialogos/DialogoEmpleado.java)**

`mostrar`: nueva cuenta de empleado y contraseña repetida; no ofrece otro dueño.

**[DialogoRestablecerContrasenia.java](src/main/java/com/tp/cine/escritorio/duenio/dialogos/DialogoRestablecerContrasenia.java)**

`mostrar`: contraseña nueva repetida para el empleado elegido.

**[FormularioDialogo.java](src/main/java/com/tp/cine/escritorio/duenio/dialogos/FormularioDialogo.java)**

`crear`, `confirmar`, `aviso`, `contraseniasValidas`, `conectarBusqueda`, `seleccionarPorId`
/`seleccionarPorNombre`: apoyo visual y de selección para formularios.

**[SelectorImagenLocal.java](src/main/java/com/tp/cine/escritorio/duenio/dialogos/SelectorImagenLocal.java)**

`seleccionar`, `actualizarVistaPrevia`, `mimePorExtension`: selección local, tamaño, codificación
y previsualización de imágenes.

**[Opcion.java](src/main/java/com/tp/cine/escritorio/duenio/dialogos/Opcion.java)**

`record` con ID y etiqueta; `function toString() { [native code] }` permite mostrar el nombre en el combo conservando su
identificador.

### `empleado/`

**[EmpleadoPanel.java](src/main/java/com/tp/cine/escritorio/empleado/EmpleadoPanel.java)**

Compone Control de acceso, Consumos, Funciones, Salas y Butacas; registra módulos y `botonAvisos`.

**[modulos/AvisosModulo.java](src/main/java/com/tp/cine/escritorio/empleado/modulos/AvisosModulo.java)**

`iniciarMonitoreoAvisos`, `consultarAvisos`, `mostrarHistorialAvisos` y `mostrarAvisos`.
`detener`/`detenerMonitoreoAvisos` paran el temporizador al salir.

**[paneles/FuncionesPanel.java](src/main/java/com/tp/cine/escritorio/comun/paneles/FuncionesPanel.java)**

Tabla consultable y recarga; no ofrece editar fecha/horario al empleado.

**[paneles/SalasPanel.java](src/main/java/com/tp/cine/escritorio/comun/paneles/SalasPanel.java)**

Consulta de salas y botón para cambiar estado, además del flujo por detalle.
Estos dos paneles operativos viven en `comun/paneles/`: son vistas del módulo compartido,
no dependencias de `comun` hacia la implementación del empleado.

El empleado puede validar entradas, entregar productos y gestionar incidencias de salas/butacas. No
debe marcar una venta como ocupación física ni liberar una butaca vendida: para mantenimiento usa
fuera de servicio/disponible. Los permisos efectivos se comprueban otra vez en el backend.

## Recorridos para estudiar

### Compra web de entradas y productos

1. `main.jsx` instala proveedores; `RutasAplicacion` elige `PaginaCartelera` o `PaginaPelicula` dentro de
   `EstructuraSitio`.
2. Al elegir función, la página abre `PanelAccesoCompra` si hace falta sesión o llama a
   `ContextoCompra.iniciarCompraPelicula` y navega a butacas.
3. `PaginaButacasCompra.alternarButacaSeleccionada` solicita la reserva con `api.reservarButaca`. Si responde
   bien, actualiza `borrador.selectedSeats`; `MapaButacas` solo dibuja ese estado. Se combinan IDs
   vendidos de `/funciones/{id}/butacas-ocupadas` con reservas activas.
4. `PaginaCandyCompra` reutiliza `CatalogoCandy`. `actualizarConsumo` conserva cantidades y
   `marcarCandyVisitado` permite continuar con o sin productos. No se crea un ticket todavía.
5. `PaginaPagoCompra` usa `usePago`, `SelectorMetodoPago` y `ResumenPago`. `pagar`
   solicita `/compras`; la API valida y guarda. `pagoEnCurso` pausa el control visual de
   vencimiento mientras responde el pago, sin cambiar las reglas del servidor.
6. Ante éxito se limpia el borrador y `CompraExitosa` muestra `DetalleTicket`;
   `ContextoCuenta.recargarTickets` renueva el historial. Ante error se conserva información para
   corregir/reintentar.

Si se sale del flujo, `CarritoActivo` permite continuar o cancelar. El heartbeat no renueva reservas
indefinidamente: al vencer, el contexto limpia las selecciones y muestra el aviso. `sessionStorage`
conserva un borrador de esa pestaña, no una compra pagada ni una autorización.

### Acceso y cuenta

`AccionesEncabezado` abre `PanelAccesoCompra`; la página de cuenta también usa `FormularioIngreso`
/`FormularioRegistro`. Sus acciones llaman a `ContextoSesion` y después a `api/cliente.js`. La recuperación
se concentra en `RecuperacionContrasenia`; la verificación muestra un correo simulado. Una nueva
petición o una cuenta distinta no debe recibir el resultado tardío de la anterior: por eso los
Context controlan la vigencia de las cargas y limpian datos privados al salir.

### QR y operación de Swing

El listado compartido muestra las compras sin entradas como "Compra de Candy" y agrega los
productos con sus cantidades para consultar y buscar. Fecha, horario y sala quedan sin aplicar
si no hay función. El estado "Consumos pendientes" no implica que se hayan validado entradas.
Si se intenta validar acceso con un ticket solo de Candy, se indica utilizar la sección Consumos
sin enviar una validación de entradas al servidor.

`VentanaInicioSesion.iniciarSesion` -> `SesionApi` -> `ClienteApi` -> respuesta del backend ->
`VentanaPrincipal` -> `DuenioPanel` o `EmpleadoPanel`. Al seleccionar una sección,
`PanelPersonalBase` muestra su panel sin crear otro módulo cada vez.

En Tickets: `TicketsPanel` captura QR o selección manual -> `VentasModulo.leerQrAcceso`
/`validarEntradasManualmente` -> `TicketsApi` -> API. El módulo advierte sobre consumos pendientes
antes de validar acceso. En Consumos, el campo QR utiliza `entregarConsumosPorQr`; entregar
productos no reemplaza la validación de entradas. El detalle se consulta en ambos casos y la tabla
se recarga tras la respuesta.

Los IDs se capturan antes de abrir confirmaciones o hacer peticiones: si la tabla cambia mientras
tanto, la acción no debe aplicarse a otra fila. `detener` evita actualizaciones tardías al cerrar
una sección/sesión, pero no revierte una escritura que el servidor ya procesó.

### Editar película o informar incidencia desde Swing

`PeliculasPanel` -> `PeliculasModulo.formulario` -> `DialogoPelicula.mostrar` -> `Optional<Datos>` ->
`CarteleraApi` -> `ClienteApi`. Tras guardar, `AdministracionPanel.recargar` actualiza el conjunto
compartido y cada CRUD aplica sus datos. Cancelar el diálogo no hace una petición de modificación.

En una sala: el botón/detalle del panel llama a `SalasModulo` (o `SalasAdministracionModulo` para
dueño), abre `DialogoEstadoSala` y envía la petición con `SalasApi`. El backend cambia estado y
genera avisos. `AvisosModulo` consulta pendientes e historial; marcar leído no elimina la
incidencia.

## Dónde modificar cada cosa

**URL de una página / URL de una petición**

`routes/RutasAplicacion.jsx`/ `api/cliente.js` en React; clases `comun/api/` en Swing.

**Encabezado, carrito o footer web**

Componentes `layout/` y CSS `styles/layout/`.

**Tamaño de funciones o ajustes del celular**

CSS de la página y luego su hoja `styles/responsive/`; no el service Java.

**Flujo de pago / resumen / éxito**

`usePago.js`/ `ResumenPedido.jsx` y `ResumenPago.jsx`/ `CompraExitosa.jsx`.

**Apariencia de tarjeta o QR en pantalla**

`TarjetaPago.jsx`/ `DetalleTicket.jsx` y sus CSS. El PDF cambia en
`backend/servicios/comunicacion/TicketPdfService.java` bajo `src/main/java/com/tp/cine/`.

**Duración de reservas, precio o autorización**

Services e interceptores del backend. El contador/botón del frontend no establece la regla.

**Texto/posición de un control Swing**

El `...Panel` o `Dialogo...` correspondiente.

**Acción ejecutada por ese control**

Su callback en `...Modulo`, luego la clase `...Api` y el endpoint/service.

**Columnas, búsqueda o etiquetas Swing**

`ConfiguradorTablas`, `BuscadorTabla`/`TextoBusqueda`, `FormatoSwing`.

**Dibujo de sala operativa / editor de distribución**

`MapaButacasPanel`/ `EditorDistribucionSala`.

**Consultar ocupación por función en Swing**

`ButacasModulo` obtiene la disponibilidad mediante `SalasApi.listarButacasOcupadas` y entrega
el estado al `MapaButacasPanel`. No modificar el estado físico de la butaca para representar
una venta: una misma sala puede tener otras funciones con esos lugares disponibles.

**Orden de estudio:** entrada -> rutas/ventana y rol -> una página/panel -> su hook/context o módulo
-> cliente HTTP -> controller/service correspondiente. Explicar un clic completo primero; revisar
después CSS, componentes compartidos y utilidades. No es necesario memorizar todos los getters,
imports ni métodos auxiliares de dibujo.

## Verificación externa

Las pruebas están fuera del repositorio, en
`C:/Users/lopez/Documents/Codex/2026-08-13/ya/flujos-estables/`. El script
`Ejecutar-Pruebas.ps1 -Proyecto <ruta> -Suite Web` utiliza React ya iniciado. `-BaseWeb` permite
cambiar `http://127.0.0.1:5173`; `-PlaywrightModule` acepta la ubicación externa de Playwright.
Las respuestas de negocio se simulan: estas pruebas web no compran ni modifican usuarios reales.

- `ReservasWeb.cjs`: respuestas tardías, reservas perdidas, butacas vendidas y pago lento.
- `VencimientoTarjetaWeb.cjs`: selector compartido de mes/año en el perfil, meses vencidos y
  guardado de tarjeta en PC/celular, con tema claro y oscuro.
- `CerrarSesionWeb.cjs`: cancelar/confirmar cierre en PC y celular, limpieza de sesión y
  liberación de reservas de una compra en curso.
- `PagosWeb.cjs`: pago confirmado aunque fallen lecturas, respuesta perdida, recuperación tras
  recargar, misma referencia de compra y rechazo definitivo.
- `VistasWeb.cjs`: nueve pantallas en celular, tablet y PC, sin errores de ejecución.
- `CancelacionWeb.cjs`: conflicto de cancelación, lectura fallida del estado actual y vencimiento
  del botón al superar las dos horas previas a la función.
- `fixtures/FrontendFixtures.cjs`: datos y respuestas controladas para las pantallas.
- `swing/` y `mantenimiento-tests/`: catálogo/plano compartidos y confirmación del mantenimiento
  antes de enviar la modificación al servidor.

No se agregan tests ni dependencias de Playwright/JUnit al proyecto de la aplicación.
