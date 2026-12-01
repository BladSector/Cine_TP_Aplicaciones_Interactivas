import Modal from './Modal'

export default function DialogoConfirmacion({
  titulo,
  mensaje,
  etiquetaConfirmar = 'Confirmar',
  etiquetaCancelar = 'Cancelar',
  peligro = false,
  cargando = false,
  alConfirmar,
  alCancelar,
}) {
  return (
    <Modal
      titulo={titulo}
      compacto
      alCerrar={alCancelar}
      cierreDeshabilitado={cargando}
      acciones={(
        <>
          <button type="button" className="secondary-button" onClick={alCancelar} disabled={cargando}>
            {etiquetaCancelar}
          </button>
          <button
            type="button"
            className={peligro ? 'danger-button' : 'primary-button'}
            onClick={alConfirmar}
            disabled={cargando}
          >
            {cargando ? 'Procesando…' : etiquetaConfirmar}
          </button>
        </>
      )}
    >
      <p className="confirm-dialog__message">{mensaje}</p>
    </Modal>
  )
}
