export default function FormularioIngreso({
  formulario,
  error,
  aviso,
  enviando,
  compra,
  alCambiar,
  alEnviar,
  alOlvidarContrasenia,
  className = '',
}) {
  return (
    <>
      {aviso && <div className="info-box">{aviso}</div>}

      <form className={`stack-form ${className}`.trim()} onSubmit={alEnviar}>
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

        {error && <div className="info-box info-box--error">{error}</div>}

        <button type="submit" className="primary-button" disabled={enviando}>
          {enviando ? 'Procesando…' : compra ? 'Ingresar y continuar' : 'Ingresar'}
        </button>

        <button
          type="button"
          className="text-button auth-recovery-link"
          onClick={alOlvidarContrasenia}
          disabled={enviando}
        >
          ¿Olvidaste la contraseña?
        </button>
      </form>
    </>
  )
}
