export default function FormularioRegistro({
  formulario,
  error,
  enviando,
  alCambiar,
  alEnviar,
  className = '',
  agruparCamposNombre = false,
}) {
  const camposNombre = (
    <>
      <label>
        Nombre
        <input name="nombre" value={formulario.nombre} onChange={alCambiar} required />
      </label>

      <label>
        Apellido
        <input name="apellido" value={formulario.apellido} onChange={alCambiar} required />
      </label>
    </>
  )

  return (
    <form className={`stack-form ${className}`.trim()} onSubmit={alEnviar}>
      {agruparCamposNombre
        ? <div className="form-grid form-grid--two">{camposNombre}</div>
        : camposNombre}

      <label>
        Correo electrónico
        <input
          type="email"
          name="email"
          value={formulario.email}
          onChange={alCambiar}
          required
        />
      </label>

      <label>
        Contraseña
        <input
          type="password"
          name="contrasenia"
          value={formulario.contrasenia}
          onChange={alCambiar}
          minLength="4"
          required
        />
      </label>

      <label>
        Repetir contraseña
        <input
          type="password"
          name="contraseniaConfirmacion"
          value={formulario.contraseniaConfirmacion}
          onChange={alCambiar}
          minLength="4"
          required
        />
      </label>

      {error && <div className="info-box info-box--error">{error}</div>}

      <button type="submit" className="primary-button" disabled={enviando}>
        {enviando ? 'Procesando…' : 'Crear cuenta'}
      </button>
    </form>
  )
}
