# Film Zone

Sistema académico de gestión de un cine. React es la web del espectador; Swing es la aplicación del
dueño y los empleados. Las dos interfaces consumen la misma API Spring Boot, que aplica las reglas y
utiliza MySQL.

## Documentación del código

Hay dos guías, sin recorridos repetidos ni una guía de ejecución aparte:

**[Backend](GUIA_BACKEND.md)**

Configuración, seguridad, controladores, servicios, repositorios, entidades, enums, recursos y scripts
SQL. Archivos y métodos para seguir cada operación.

**[Frontend: React y Swing](GUIA_FRONTEND.md)**

Páginas, componentes, estado, hooks, CSS y cliente HTTP de React; ventanas, módulos, paneles,
diálogos y comunicación de Swing.

Las guías incluyen el flujo de compra, reservas, pago, ticket/QR y operación del personal, además de
un mapa de dónde modificar cada cosa. Los métodos principales se explican por responsabilidad; no se
repiten getters ni código obvio.

## Ubicación rápida

- `frontend/src/`: código de React.
- `src/main/java/com/tp/cine/escritorio/`: código de Swing.
- `src/main/java/com/tp/cine/backend/`: backend, separado en capas y temas del negocio.
- `src/main/java/com/tp/cine/TpCineApiApplication.java`: arranque de la API.
- `src/main/resources/`: configuración e imágenes públicas.
- `database/`: seed, programación semanal y material de películas.

`target/`, `frontend/dist/` y `frontend/node_modules/` son archivos generados, no código fuente
para editar.

## Criterio de organización

Se priorizan nombres en español sin tildes ni `ñ` en archivos y paquetes propios del proyecto.
Se conservan convenciones de las herramientas: `Controller`, `Service`, `Repository`, el prefijo
`use` de los hooks y las carpetas habituales de React. Los textos de pantalla llevan su ortografía
normal. Las URLs, los campos JSON, las claves de almacenamiento y las tablas no se traducen al
renombrar un archivo.

Los componentes no deciden importes ni permisos de compra: presentan el resultado del backend.
La lógica de membresías de React vive en su hook; la de negocio, en `MembresiaService`.
Swing comparte salas y funciones mediante un `CatalogoSalas` por sesión, sin duplicar sus lecturas
entre las tablas administrativas, las operativas y el plano de butacas.

```text
src/main/java/com/tp/cine/
  TpCineApiApplication.java
  backend/
    controladores/         Entrada HTTP y respuestas
    servicios/             Operaciones y reglas de negocio
    repositorios/          Consultas de base de datos
    modelo/                Entidades, enums y conversores
    configuracion/         Configuración de Spring
    seguridad/             Permisos y auditoría de peticiones
  escritorio/
    inicio/                AplicacionEscritorio y VentanaInicioSesion
    comun/                 VentanaPrincipal, API, módulos, vistas y utilidades compartidas
    duenio/                Gestión del dueño
    empleado/              Operación del empleado
```

Para seguir una operación: página o panel -> hook o módulo -> cliente HTTP -> controlador ->
servicio -> repositorio -> entidad. Por ejemplo, el plano de Swing se coordina en
`ButacasModulo`, se dibuja en `MapaButacasPanel` y consulta la API mediante `SalasApi`.
La guía del frontend relaciona cada pantalla con sus archivos; la del backend continúa el recorrido.

**Atención:** `database/seed_demo.sql` elimina los datos anteriores. Para renovar solo funciones
existe `database/completar_funciones_1_semana.sql`; su comportamiento se explica en la guía del
backend. El cobro y los correos de confirmación/recuperación de la demostración son simulados: usar
datos ficticios.

## Pruebas externas

Por decisión del equipo, las pruebas no se mezclan con el código de la aplicación. Están en
`C:/Users/lopez/Documents/Codex/2026-08-13/ya/flujos-estables/`, fuera del repositorio. El script
`Ejecutar-Pruebas.ps1 -Proyecto <ruta-del-repositorio> -Suite <Rapidas|Integracion|Web|Todas>`
recibe la ubicación del proyecto. Las guías explican qué verifica cada grupo.
