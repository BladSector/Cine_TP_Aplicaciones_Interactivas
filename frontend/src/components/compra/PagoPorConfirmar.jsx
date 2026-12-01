import { Link } from 'react-router-dom'

export default function PagoPorConfirmar({ error, alComprobar, membresia }) {
  return (
    <section className="purchase-page purchase-panel purchase-pending" role="status">
      <p className="eyebrow">Pago por confirmar</p>
      <h1>Comprobemos tu compra</h1>
      <p>No recibimos la confirmación. Esto no significa que el pago haya fallado.</p>
      <p>
        {membresia
          ? 'Consultaremos tu plan sin volver a enviar el pago.'
          : 'Continuaremos el mismo intento: no se creará otra compra si ya se completó.'}
      </p>
      {error && <p className="info-box info-box--error">{error}</p>}
      <div className="purchase-pending__actions">
        <button type="button" className="primary-button" onClick={alComprobar}>
          Comprobar compra
        </button>
        <Link className="secondary-button" to={membresia ? '/club' : '/cuenta'}>
          {membresia ? 'Revisar mi plan' : 'Ver mis tickets'}
        </Link>
      </div>
    </section>
  )
}
