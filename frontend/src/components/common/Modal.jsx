import { createPortal } from 'react-dom'
import useDialogo from '../../hooks/useDialogo'

export default function Modal({ titulo, children, alCerrar, acciones, compacto = false, cierreDeshabilitado = false }) {
  const { referenciaDialogo, solicitarCierre } = useDialogo({ alCerrar, cierreDeshabilitado })

  return createPortal(
    <div className="modal-backdrop" role="presentation" onMouseDown={solicitarCierre}>
      <section
        ref={referenciaDialogo}
        tabIndex={-1}
        className={`modal-panel${compacto ? ' modal-panel--compact' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onMouseDown={(evento) => evento.stopPropagation()}
      >
        <header className="modal-header">
          <h2>{titulo}</h2>
          <button type="button" className="modal-close" onClick={solicitarCierre} disabled={cierreDeshabilitado} aria-label="Cerrar">
            &times;
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {acciones && <footer className="modal-actions">{acciones}</footer>}
      </section>
    </div>,
    document.body,
  )
}
