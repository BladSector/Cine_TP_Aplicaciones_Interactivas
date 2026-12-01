const CONTENIDO = {
  privacidad: {
    antetitulo: 'Información legal',
    titulo: 'Política de privacidad',
    introduccion: 'En Film Zone cuidamos los datos que utilizás para crear tu cuenta y realizar compras.',
    secciones: [
      ['Datos que recopilamos', 'Podemos registrar datos de identificación y contacto, información de la cuenta, métodos de pago asociados y el historial de tickets y consumos.'],
      ['Cómo usamos la información', 'Utilizamos estos datos para administrar tu cuenta, procesar compras, emitir tickets, enviar confirmaciones y brindar asistencia.'],
      ['Seguridad', 'El acceso a la cuenta requiere autenticación. En la interfaz, las tarjetas guardadas se identifican únicamente por sus últimos números.'],
      ['Comunicaciones', 'El correo registrado se utiliza para verificaciones de cuenta, recuperación de acceso y envío de comprobantes de compra.'],
      ['Actualización de datos', 'Podés consultar y modificar tus datos personales desde Mi cuenta. También podés eliminar métodos de pago que ya no utilices.'],
    ],
  },
  normas: {
    antetitulo: 'Antes de tu visita',
    titulo: 'Normas del cine',
    introduccion: 'Estas normas ayudan a que todas las personas disfruten la función de manera segura y ordenada.',
    secciones: [
      ['Ingreso a la sala', 'Presentá el código QR de tu ticket al personal. Cada entrada puede validarse una sola vez y corresponde a la función, sala y butaca indicadas.'],
      ['Horarios', 'Recomendamos llegar con anticipación. Una vez iniciada la función, el ingreso podrá limitarse para no interrumpir la experiencia.'],
      ['Butacas', 'Respetá la ubicación asignada. Las butacas señaladas como fuera de servicio no pueden utilizarse.'],
      ['Convivencia', 'Mantené el teléfono en silencio, evitá conversaciones durante la película y seguí las indicaciones del personal.'],
      ['Consumos', 'Los productos comprados pueden retirarse presentando el mismo QR. La entrega queda registrada en el ticket.'],
      ['Cancelaciones y reembolsos', 'Las entradas pueden cancelarse desde Mis tickets hasta 2 horas antes de la función. Las compras del candy pueden cancelarse mientras no hayan sido entregadas. No se admiten cancelaciones de entradas validadas ni de consumos entregados.'],
    ],
  },
}

export default function PaginaLegal({ tipo }) {
  const contenido = CONTENIDO[tipo]

  return (
    <article className="legal-page">
      <header className="legal-page__header">
        <p className="eyebrow">{contenido.antetitulo}</p>
        <h1>{contenido.titulo}</h1>
        <p>{contenido.introduccion}</p>
      </header>

      <div className="legal-page__content">
        {contenido.secciones.map(([titulo, texto]) => (
          <section key={titulo}>
            <h2>{titulo}</h2>
            <p>{texto}</p>
          </section>
        ))}
      </div>
    </article>
  )
}
