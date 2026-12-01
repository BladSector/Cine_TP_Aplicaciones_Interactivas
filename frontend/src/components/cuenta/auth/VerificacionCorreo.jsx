export default function VerificacionCorreo({
  correo,
  error,
  enviando,
  alVerificar,
}) {
  return (
    <div className="stack-form">
      <p>Confirmá tu correo para habilitar la compra.</p>

      <div className="simulated-mail">
        <p className="eyebrow">Correo simulado</p>
        <strong>{correo}</strong>
      </div>

      {error && <div className="info-box info-box--error">{error}</div>}

      <button
        type="button"
        className="primary-button"
        onClick={alVerificar}
        disabled={enviando}
      >
        {enviando ? 'Verificando…' : 'Confirmar correo y continuar'}
      </button>
    </div>
  )
}
